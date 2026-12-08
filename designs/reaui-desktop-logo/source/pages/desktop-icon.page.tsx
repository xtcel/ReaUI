import { Page, Frame, Rect, Text, Image, Vector } from '@rea/design';

export default (
  <Page id="desktop-icon" designId="page-desktop-icon" name="桌面端图标 · 可编辑稿" className="bg-[#e2e5eb]">
    <Frame designId="artboard-editable-icon" name="方案 C · 桌面端图标（可编辑原语）" className="absolute left-0 top-0 w-[1024px] h-[1024px] bg-[#e6eaf1]">
      <Frame
        designId="squircle-base"
        name="macOS 图标底座（白瓷）"
        className="absolute left-[100px] top-[100px] w-[824px] h-[824px] rounded-[184px] [background-image:linear-gradient(180deg,#FFFFFF_0%,#F6F8FC_52%,#E5ECF6_100%)] border-2 border-[#0f172a]/12 shadow-[0px_32px_64px_0px_rgba(30,41,59,0.16),0px_12px_24px_0px_rgba(30,41,59,0.10)] overflow-hidden"
      >
        <Frame
          designId="code-layer-card"
          name="底层 · 钴蓝代码卡片"
          className="absolute left-[144px] top-[158px] w-[380px] h-[380px] rotate-[-7deg] rounded-[60px] [background-image:linear-gradient(145deg,#6192FF_0%,#356AF0_45%,#1C44B8_100%)] border-[3px] border-[#afc9ff]/80 shadow-[-8px_22px_36px_0px_rgba(28,67,181,0.30)]"
        >
          <Vector
            designId="code-chevron"
            name="代码尖括号"
            className="absolute left-[46px] top-[56px] w-[36px] h-[64px] fill-none stroke-[#ffffff] stroke-[12] [stroke-linecap:round] [stroke-linejoin:round]"
            viewBox="0 0 36 64"
            d="M 30 6 L 6 32 L 30 58"
          />
          <Vector
            designId="code-slash"
            name="代码斜杠"
            className="absolute left-[92px] top-[52px] w-[28px] h-[72px] fill-none stroke-[#b8d2ff] stroke-[11] [stroke-linecap:round]"
            viewBox="0 0 28 72"
            d="M 22 6 L 6 66"
          />
        </Frame>

        <Frame
          designId="acrylic-canvas-card"
          name="上层 · 磨砂亚克力画布"
          className="absolute left-[256px] top-[280px] w-[386px] h-[370px] rounded-[56px] [background-image:linear-gradient(145deg,#FFFFFFD1_0%,#F4F8FFA3_55%,#E2EDFF8F_100%)] backdrop-blur-[22px] border-[2.5px] border-[#ffffff]/92 shadow-[0px_24px_44px_0px_rgba(17,42,112,0.22),inset_0px_2px_4px_0px_rgba(255,255,255,0.96)]"
        >
          <Rect
            designId="ui-pill-1"
            name="界面条 · 主蓝"
            className="absolute left-[50px] top-[50px] w-[118px] h-[22px] rounded-full [background-image:linear-gradient(90deg,#356AF0EB_0%,#4D80FFD9_100%)]"
          />
          <Rect
            designId="ui-pill-2"
            name="界面条 · 次灰蓝"
            className="absolute left-[184px] top-[50px] w-[74px] h-[22px] rounded-full bg-[#8ca8e6]/40"
          />
          <Rect
            designId="ui-pill-3"
            name="界面条 · 副标题"
            className="absolute left-[50px] top-[88px] w-[178px] h-[22px] rounded-full bg-[#8ca8e6]/40"
          />
          <Rect
            designId="ui-pill-4"
            name="界面条 · 状态胶囊"
            className="absolute left-[244px] top-[88px] w-[56px] h-[22px] rounded-full [background-image:linear-gradient(90deg,#356AF0EB_0%,#4D80FFD9_100%)]"
          />
          <Rect
            designId="ui-block-accent"
            name="画布区块 · 主强调块"
            className="absolute left-[50px] top-[194px] w-[150px] h-[118px] rounded-[26px] [background-image:linear-gradient(150deg,#356AF02E_0%,#356AF014_100%)] border-2 border-[#356af0]/35"
          />
          <Rect
            designId="ui-block-light"
            name="画布区块 · 浅磨砂块"
            className="absolute left-[220px] top-[194px] w-[116px] h-[118px] rounded-[26px] [background-image:linear-gradient(150deg,#FFFFFFD6_0%,#EBF2FFA8_100%)] border-2 border-[#356af0]/20"
          />
        </Frame>

        <Rect
          designId="resize-anchor-node"
          name="右下角 · 缩放控制锚点"
          className="absolute left-[602px] top-[610px] w-[72px] h-[72px] rounded-[20px] [background-image:linear-gradient(145deg,#6293FF_0%,#356AF0_52%,#1E46BD_100%)] border-[4px] border-[#ffffff] shadow-[0px_12px_22px_0px_rgba(30,70,189,0.38)]"
        />
      </Frame>
    </Frame>

    <Frame designId="artboard-export-assets" name="方案 C · 导出资产（SVG / PNG）" className="absolute left-[1104px] top-0 w-[640px] h-[1024px] bg-[#ffffff] border border-[#e5e7eb] rounded-[16px]">
      <Text designId="assets-eyebrow" name="资产栏眉" className="absolute left-[48px] top-[44px] w-[544px] h-[20px] text-[12px] leading-[20px] font-semibold tracking-[1px] text-[#356af0]">
        {"OPTION C · PRODUCTION ASSETS"}
      </Text>
      <Text designId="assets-title" name="资产标题" className="absolute left-[48px] top-[70px] w-[544px] h-[34px] text-[24px] leading-[34px] font-semibold text-[#1b1e23]">
        {"矢量与透明位图交付资产"}
      </Text>
      <Text designId="assets-desc" name="资产说明" className="absolute left-[48px] top-[110px] w-[544px] h-[22px] text-[13px] leading-[22px] text-[#656d79]">
        {"左侧画板由 REA UI 原生图层构成，右侧内置 SVG 与透明 PNG 交付件。"}
      </Text>

      <Frame designId="asset-svg-card" name="SVG 矢量资产卡片" className="absolute left-[48px] top-[160px] w-[544px] h-[420px] bg-[#f8fafc] border border-[#e5e7eb] rounded-[16px]">
        <Image designId="asset-svg-image" name="reaui-app-icon.svg" src="assets/reaui-app-icon.svg" className="absolute left-[112px] top-[24px] w-[320px] h-[320px]" />
        <Text designId="asset-svg-label" name="SVG 标签" className="absolute left-[24px] top-[356px] w-[496px] h-[22px] text-[13px] leading-[22px] font-medium text-[#30343b] text-center">
          {"reaui-app-icon.svg · 1024×1024 纯矢量主图标"}
        </Text>
        <Text designId="asset-svg-sub" name="SVG 副标" className="absolute left-[24px] top-[380px] w-[496px] h-[18px] text-[11px] leading-[18px] font-mono text-[#656d79] text-center">
          {"assets/reaui-app-icon.svg"}
        </Text>
      </Frame>

      <Frame designId="asset-mark-card" name="PNG 透明标志卡片" className="absolute left-[48px] top-[604px] w-[544px] h-[368px] bg-[#16191f] border border-[#2a303b] rounded-[16px]">
        <Image designId="asset-mark-image" name="reaui-logo-mark-512.png" src="assets/reaui-logo-mark-512.png" className="absolute left-[162px] top-[32px] w-[220px] h-[220px]" />
        <Text designId="asset-mark-label" name="标志标签" className="absolute left-[24px] top-[282px] w-[496px] h-[22px] text-[13px] leading-[22px] font-medium text-[#ffffff] text-center">
          {"reaui-logo-mark · 透明图形标志（深色界面适配）"}
        </Text>
        <Text designId="asset-mark-sub" name="标志副标" className="absolute left-[24px] top-[308px] w-[496px] h-[18px] text-[11px] leading-[18px] font-mono text-[#98a1ae] text-center">
          {"assets/reaui-logo-mark-512.png"}
        </Text>
      </Frame>
    </Frame>
  </Page>
);
