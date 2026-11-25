import { AssetRow } from './asset-ai.types';

export const MOCK_ASSET_STATISTICS = {
  inStock: 128,
  inUse: 356,
  repair: 12,
  scrap: 7,
  borrow: 23,
};

export const MOCK_ASSETS: Record<'physicalmachine' | 'virtualmachine', AssetRow[]> = {
  physicalmachine: [
    {
      no: 'PC-1001',
      name: '核心业务服务器 01',
      location: '机房A-01机柜',
      model: 'PowerEdge R750',
      owner: '张伟',
      status: '在库',
    },
    {
      no: 'PC-1002',
      name: '数据库服务器 01',
      location: '机房A-02机柜',
      model: 'PowerEdge R760',
      owner: '李娜',
      status: '在用',
    },
    {
      no: 'PC-1003',
      name: '备份服务器 01',
      location: '机房B-03机柜',
      model: 'ThinkSystem SR650',
      owner: '王强',
      status: '在库',
    },
    {
      no: 'PC-1004',
      name: '应用服务器 01',
      location: '机房B-05机柜',
      model: 'HPE ProLiant DL380',
      owner: '赵敏',
      status: '维修',
    },
    {
      no: 'PC-1005',
      name: '测试服务器 01',
      location: '机房C-01机柜',
      model: 'PowerEdge R650',
      owner: '陈晨',
      status: '在库',
    },
    {
      no: 'PC-1006',
      name: '文件服务器 01',
      location: '机房C-02机柜',
      model: 'ThinkSystem SR630',
      owner: '刘洋',
      status: '在用',
    },
  ],
  virtualmachine: [
    {
      no: 'VM-2001',
      name: '资产门户应用节点',
      location: '生产虚拟化集群',
      model: '8C / 32G',
      owner: '应用平台组',
      status: '在用',
    },
    {
      no: 'VM-2002',
      name: 'CMDB 数据库节点',
      location: '生产虚拟化集群',
      model: '16C / 64G',
      owner: '数据平台组',
      status: '在用',
    },
    {
      no: 'VM-2003',
      name: '报表服务节点',
      location: '测试虚拟化集群',
      model: '4C / 16G',
      owner: '运营组',
      status: '在库',
    },
  ],
};

export const MOCK_PROCESS_CONFIGS = [
  { code: 'EQUIP_MOVEMENT', name: '资产移动' },
  { code: 'EQUIP_ON_SHELF', name: '资产上架' },
  { code: 'EQUIP_OFF_SHELF', name: '资产下架' },
  { code: 'OUT_BOUND', name: '资产出库' },
  { code: 'WAREHOUSE_ENTRY', name: '资产入库' },
  { code: 'SECURITY_ASSESSMENT', name: '安全接入' },
];

export function getMockAssets(ciTypeKey: string, limit = 50): AssetRow[] {
  const assets =
    ciTypeKey === 'virtualmachine'
      ? MOCK_ASSETS.virtualmachine
      : MOCK_ASSETS.physicalmachine;
  return assets.slice(0, limit).map((asset) => ({ ...asset }));
}
