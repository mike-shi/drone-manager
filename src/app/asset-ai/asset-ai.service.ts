import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, delay, of } from 'rxjs';
import { environment } from '../../environments/environment';
import { ChatStreamDelta, StreamCallbacks } from './asset-ai.types';
import {
  MOCK_ASSET_STATISTICS,
  MOCK_PROCESS_CONFIGS,
  getMockAssets,
} from './asset-ai.mock';

const ITAM_PATH = 'AppGlobals.itamPath';
const CMDB_PATH = 'AppGlobals.cmdbPath';
const CHAT_ENDPOINT = '/itcm/api/v1/chat/completions';
const MOCK_RESPONSE_DELAY = 240;

interface MockStreamEvent {
  delay: number;
  delta?: ChatStreamDelta;
}

@Injectable({ providedIn: 'root' })
export class AssetAiService {
  readonly isMockMode = environment.api.useMock;
  private mockRequestSequence = 1;

  constructor(private http: HttpClient) {}

  searchAssets(
    ciTypeKey: string,
    conditions: any[],
    page: { number: number; size: number },
    scope: 'me' | 'all' = 'me',
  ): Observable<any> {
    if (this.isMockMode) {
      const rows = getMockAssets(ciTypeKey, page.size);
      return of({
        success: true,
        data: {
          rows,
          total: rows.length,
          page: page.number,
          size: page.size,
        },
      }).pipe(delay(MOCK_RESPONSE_DELAY));
    }

    const url =
      scope === 'me'
        ? `${CMDB_PATH}/ci-info/me/search/${ciTypeKey}`
        : `${CMDB_PATH}/ci-info/search/${ciTypeKey}`;
    return this.http.post(url, { conditions }, {
      params: { page: page.number, size: page.size },
    });
  }

  startProcess(body: any): Observable<any> {
    if (this.isMockMode) {
      const sequence = String(this.mockRequestSequence++).padStart(3, '0');
      const date = new Date();
      const datePart = [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, '0'),
        String(date.getDate()).padStart(2, '0'),
      ].join('');
      return of({
        success: true,
        data: {
          id: `mock-process-${datePart}-${sequence}`,
          requestNo: `AI-${datePart}-${sequence}`,
          processCode: body?.code,
          status: 'RUNNING',
        },
      }).pipe(delay(MOCK_RESPONSE_DELAY));
    }
    return this.http.post(`${ITAM_PATH}/processes/start`, body);
  }

  getProcessConfigAll(): Observable<any> {
    if (this.isMockMode) {
      return of({ success: true, data: MOCK_PROCESS_CONFIGS }).pipe(
        delay(MOCK_RESPONSE_DELAY),
      );
    }
    return this.http.get(`${ITAM_PATH}/processes/config/all`);
  }

  getAssetStatistics(): Observable<any> {
    if (this.isMockMode) {
      return of({ success: true, data: { ...MOCK_ASSET_STATISTICS } }).pipe(
        delay(MOCK_RESPONSE_DELAY),
      );
    }
    return this.http.get(`${CMDB_PATH}/ci-info/me/statistics?limit=6`);
  }

  private getAuthHeader(): string {
    // const token = this.auth.getJwtToken();
    return 'token'
  }

  streamChat(
    payload: {
      messages: { role: string; content: string }[];
      model?: string;
      llmModelConfigId?: number;
      conversationId?: number;
      scene?: string;
      bizId?: string;
      persist?: boolean;
      enableThinking?: boolean;
    },
    callbacks: StreamCallbacks,
    signal?: AbortSignal,
  ): Promise<void> {
    if (this.isMockMode) {
      return this.streamMockChat(payload, callbacks, signal);
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Authorization: this.getAuthHeader(),
      Accept: 'text/event-stream',
    };

    const body = {
      enableThinking: true,
      focus: 'all',
      model: 'cmdb-assistant',
      llmModelConfigId: 24,
      ...payload,
    };

    return fetch(CHAT_ENDPOINT, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal,
    })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`请求失败：${response.status}`);
        }
        const contentType = response.headers.get('content-type') || '';
        if (!contentType.includes('event-stream') && !response.body) {
          throw new Error('响应不是事件流');
        }
        callbacks.onOpen?.();
        const reader = response.body!.getReader();
        const decoder = new TextDecoder('utf-8');
        let buffer = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';
          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed || !trimmed.startsWith('data:')) continue;
            const data = trimmed.slice(5).trim();
            if (data === '[DONE]') {
              callbacks.onClose?.();
              return;
            }
            try {
              const parsed = JSON.parse(data);
              const delta = AssetAiService.parseStreamFrame(parsed);
              if (delta) callbacks.onDelta?.(delta);
            } catch {
              // ignore heartbeat / non-json chunks
            }
          }
        }
        callbacks.onClose?.();
      })
      .catch((error) => {
        if (error?.name === 'AbortError') return;
        callbacks.onError?.(error);
      });
  }

  private streamMockChat(
    payload: {
      messages: { role: string; content: string }[];
      scene?: string;
    },
    callbacks: StreamCallbacks,
    signal?: AbortSignal,
  ): Promise<void> {
    const userText =
      [...payload.messages].reverse().find((message) => message.role === 'user')
        ?.content || '';
    const script = this.buildMockStreamScript(payload.scene || '', userText);

    return new Promise((resolve) => {
      let timer: ReturnType<typeof setTimeout> | null = null;
      let active = true;

      const cleanup = (): void => {
        active = false;
        if (timer !== null) clearTimeout(timer);
        signal?.removeEventListener('abort', handleAbort);
      };
      const finish = (): void => {
        if (!active) return;
        cleanup();
        callbacks.onClose?.();
        resolve();
      };
      const handleAbort = (): void => {
        cleanup();
        resolve();
      };

      if (signal?.aborted) {
        resolve();
        return;
      }
      signal?.addEventListener('abort', handleAbort, { once: true });

      let index = 0;
      const emitNext = (): void => {
        if (!active) return;
        const event = script[index++];
        if (!event) {
          finish();
          return;
        }
        timer = setTimeout(() => {
          if (!active) return;
          if (event.delta) callbacks.onDelta?.(event.delta);
          emitNext();
        }, event.delay);
      };

      timer = setTimeout(() => {
        if (!active) return;
        callbacks.onOpen?.();
        emitNext();
      }, 80);
    });
  }

  private buildMockStreamScript(scene: string, userText: string): MockStreamEvent[] {
    if (scene === 'ASSET_QUERY') {
      const ciTypeKey = /虚拟机/.test(userText)
        ? 'virtualmachine'
        : 'physicalmachine';
      const typeLabel = ciTypeKey === 'virtualmachine' ? '虚拟机' : '物理机';
      return [
        {
          delay: 180,
          delta: { reasoningContent: `正在识别${typeLabel}查询范围与资产状态…` },
        },
        {
          delay: 260,
          delta: {
            toolCalls: [
              {
                id: 'mock-asset-search',
                type: 'function',
                function: {
                  name: 'asset_search',
                  arguments: JSON.stringify({
                    ciTypeKey,
                    conditions: [],
                    scope: 'me',
                  }),
                },
              },
            ],
          },
        },
        {
          delay: 420,
          delta: {
            answerContent:
              `已从本地 Mock 台账完成${typeLabel}查询，详细结果已整理为资产卡片。` +
              '当前数据仅用于流程演示，不包含真实业务数据。',
          },
        },
      ];
    }

    if (scene === 'WORK_ORDER_CREATE') {
      return [
        {
          delay: 180,
          delta: { reasoningContent: '正在检查工单类型、排期和资产位置信息…' },
        },
        {
          delay: 360,
          delta: {
            answerContent:
              '已根据你的描述生成工单草稿。请核对资产、位置和排期，补齐缺失项后即可提交审批。',
          },
        },
      ];
    }

    if (scene === 'ASSET_REPORT') {
      return [
        {
          delay: 180,
          delta: { reasoningContent: '正在汇总本地 Mock 资产台账并生成统计口径…' },
        },
        {
          delay: 320,
          delta: {
            answerContent:
              '## 本月资产运营概览\n\n' +
              '| 指标 | 数量 | 说明 |\n' +
              '| --- | ---: | --- |\n' +
              `| 在库 | ${MOCK_ASSET_STATISTICS.inStock} | 可领用资产 |\n` +
              `| 在用 | ${MOCK_ASSET_STATISTICS.inUse} | 当前运行资产 |\n` +
              `| 维修 | ${MOCK_ASSET_STATISTICS.repair} | 维修处理中 |\n` +
              `| 报废 | ${MOCK_ASSET_STATISTICS.scrap} | 待处置资产 |\n` +
              `| 借出 | ${MOCK_ASSET_STATISTICS.borrow} | 外部借用资产 |\n\n` +
              '> 数据来源：本地 Mock 数据，仅用于验证页面和交互流程。',
          },
        },
      ];
    }

    const greeting = /你好|您好|hello|hi/i.test(userText);
    const answer = greeting
      ? '你好，我是资产助手。当前运行在本地 Mock 模式，可以体验资产查询、工单草稿、报表生成和提交审批流程。'
      : '当前运行在本地 Mock 模式。请告诉我要查询的资产、要发起的工单，或希望生成的资产报表。';
    return [
      {
        delay: 160,
        delta: { reasoningContent: '正在理解你的资产管理工作请求…' },
      },
      {
        delay: 280,
        delta: { answerContent: answer },
      },
    ];
  }

  private static parseStreamFrame(data: any): ChatStreamDelta | null {
    const choice = data?.choices?.[0];
    const reasoningContent = choice?.delta?.reasoning_content;
    const answerContent = choice?.delta?.content;
    const toolCalls = Array.isArray(data?.agent_tool_calls) ? data.agent_tool_calls : [];
    const artifact = data?.artifact;

    if (!reasoningContent && toolCalls.length === 0 && !answerContent && !artifact) {
      return null;
    }
    return {
      reasoningContent: reasoningContent || undefined,
      toolCalls: toolCalls.length ? toolCalls : undefined,
      answerContent: answerContent || undefined,
      artifact: artifact || undefined,
    };
  }
}
