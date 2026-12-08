import { Page, Frame, Rect, Text, Image } from '@rea/design';

export default (
  <Page id="brand-sheet" designId="page-brand-sheet" name="品牌规范 · 多尺寸与场景预览" className="bg-[#e2e5eb]">
    <Frame designId="brand-board" name="REA UI 桌面端 Logo 规范 · 1440×960" className="absolute left-0 top-0 w-[1440px] h-[960px] bg-[#ffffff]">
      <Text designId="sheet-eyebrow" name="规范栏眉" className="absolute left-[64px] top-[48px] w-[480px] h-[20px] text-[12px] leading-[20px] font-semibold tracking-[1.2px] text-[#356af0]">
        {"REA UI · DESKTOP BRAND SPECIFICATION"}
      </Text>
      <Text designId="sheet-title" name="规范标题" className="absolute left-[64px] top-[76px] w-[720px] h-[44px] text-[32px] leading-[44px] font-bold text-[#1b1e23]">
        {"REA UI 桌面端 Logo 规范（方案 C）"}
      </Text>
      <Text designId="sheet-subtitle" name="规范副标题" className="absolute left-[64px] top-[128px] w-[780px] h-[24px] text-[14px] leading-[24px] text-[#656d79]">
        {"代码与画布 · 叠层折光 —— 表达 React TSX 源码与可视化画布的双向无损往返"}
      </Text>
      <Rect designId="sheet-divider" name="顶部分隔线" className="absolute left-[64px] top-[174px] w-[1312px] h-[1px] bg-[#e5e7eb]" />

      {/* Left Column: Multi-size Scaling */}
      <Frame designId="scale-section" name="多尺寸缩放预览" className="absolute left-[64px] top-[204px] w-[636px] h-[350px] bg-[#f8fafc] border border-[#e5e7eb] rounded-[16px]">
        <Text designId="scale-title" name="缩放标题" className="absolute left-[28px] top-[24px] w-[320px] h-[24px] text-[15px] leading-[24px] font-semibold text-[#1b1e23]">
          {"多尺寸清晰度验证"}
        </Text>
        <Text designId="scale-sub" name="缩放说明" className="absolute left-[28px] top-[50px] w-[500px] h-[20px] text-[12px] leading-[20px] text-[#656d79]">
          {"覆盖 macOS 启动台、访达图标与 Dock 栏常用像素规格"}
        </Text>

        <Image designId="scale-256" name="256px 图标" src="assets/reaui-app-icon-1024.png" className="absolute left-[28px] top-[92px] w-[184px] h-[184px]" />
        <Text designId="scale-256-label" name="256px 标签" className="absolute left-[28px] top-[292px] w-[184px] h-[20px] text-[12px] leading-[20px] font-mono text-[#656d79] text-center">
          {"256 / 512 / 1024 px"}
        </Text>

        <Image designId="scale-128" name="128px 图标" src="assets/reaui-app-icon-1024.png" className="absolute left-[248px] top-[148px] w-[128px] h-[128px]" />
        <Text designId="scale-128-label" name="128px 标签" className="absolute left-[248px] top-[292px] w-[128px] h-[20px] text-[12px] leading-[20px] font-mono text-[#656d79] text-center">
          {"128 px"}
        </Text>

        <Image designId="scale-64" name="64px 图标" src="assets/reaui-app-icon-1024.png" className="absolute left-[414px] top-[212px] w-[64px] h-[64px]" />
        <Text designId="scale-64-label" name="64px 标签" className="absolute left-[406px] top-[292px] w-[80px] h-[20px] text-[12px] leading-[20px] font-mono text-[#656d79] text-center">
          {"64 px"}
        </Text>

        <Image designId="scale-32" name="32px 图标" src="assets/reaui-app-icon-1024.png" className="absolute left-[526px] top-[244px] w-[32px] h-[32px]" />
        <Text designId="scale-32-label" name="32px 标签" className="absolute left-[506px] top-[292px] w-[72px] h-[20px] text-[12px] leading-[20px] font-mono text-[#656d79] text-center">
          {"32 px"}
        </Text>
      </Frame>

      {/* Right Column: Light & Dark Dock Simulation */}
      <Frame designId="dock-section" name="浅色与深色 Dock 对比" className="absolute left-[728px] top-[204px] w-[648px] h-[350px] bg-[#ffffff] border border-[#e5e7eb] rounded-[16px]">
        <Text designId="dock-title" name="Dock 标题" className="absolute left-[28px] top-[24px] w-[320px] h-[24px] text-[15px] leading-[24px] font-semibold text-[#1b1e23]">
          {"浅色与深色桌面 Dock 适配"}
        </Text>

        {/* Light Dock Card */}
        <Frame designId="dock-light-bg" name="浅色 Dock 预览" className="absolute left-[28px] top-[66px] w-[592px] h-[116px] rounded-[14px] [background-image:linear-gradient(135deg,#DFE7F4_0%,#EEF2F8_100%)] border border-[#d6deec]">
          <Frame designId="dock-light-pill" name="浅色 Dock 条" className="absolute left-[136px] top-[16px] w-[320px] h-[84px] rounded-[22px] bg-[#ffffff]/68 border border-[#ffffff]/90 shadow-[0px_10px_24px_0px_rgba(15,23,42,0.10)]">
            <Rect designId="dock-l-1" name="占位图标 1" className="absolute left-[22px] top-[16px] w-[52px] h-[52px] rounded-[13px] bg-[#cfd8e6]" />
            <Image designId="dock-l-reaui" name="REA UI 浅色 Dock" src="assets/reaui-app-icon-1024.png" className="absolute left-[92px] top-[14px] w-[56px] h-[56px]" />
            <Rect designId="dock-l-3" name="占位图标 2" className="absolute left-[166px] top-[16px] w-[52px] h-[52px] rounded-[13px] bg-[#d8e0ec]" />
            <Rect designId="dock-l-4" name="占位图标 3" className="absolute left-[236px] top-[16px] w-[52px] h-[52px] rounded-[13px] bg-[#cfd8e6]" />
          </Frame>
          <Text designId="dock-light-tag" name="浅色标签" className="absolute left-[20px] top-[48px] w-[96px] h-[20px] text-[12px] leading-[20px] font-medium text-[#475569]">
            {"Light Dock"}
          </Text>
        </Frame>

        {/* Dark Dock Card */}
        <Frame designId="dock-dark-bg" name="深色 Dock 预览" className="absolute left-[28px] top-[202px] w-[592px] h-[116px] rounded-[14px] [background-image:linear-gradient(135deg,#0E121B_0%,#1C2436_100%)] border border-[#2a3346]">
          <Frame designId="dock-dark-pill" name="深色 Dock 条" className="absolute left-[136px] top-[16px] w-[320px] h-[84px] rounded-[22px] bg-[#1e2533]/78 border border-[#ffffff]/14 shadow-[0px_12px_28px_0px_rgba(0,0,0,0.40)]">
            <Rect designId="dock-d-1" name="暗色占位 1" className="absolute left-[22px] top-[16px] w-[52px] h-[52px] rounded-[13px] bg-[#2e384b]" />
            <Image designId="dock-d-reaui" name="REA UI 深色 Dock" src="assets/reaui-app-icon-1024.png" className="absolute left-[92px] top-[14px] w-[56px] h-[56px]" />
            <Rect designId="dock-d-3" name="暗色占位 2" className="absolute left-[166px] top-[16px] w-[52px] h-[52px] rounded-[13px] bg-[#262f40]" />
            <Rect designId="dock-d-4" name="暗色占位 3" className="absolute left-[236px] top-[16px] w-[52px] h-[52px] rounded-[13px] bg-[#2e384b]" />
          </Frame>
          <Text designId="dock-dark-tag" name="深色标签" className="absolute left-[20px] top-[48px] w-[96px] h-[20px] text-[12px] leading-[20px] font-medium text-[#98a1ae]">
            {"Dark Dock"}
          </Text>
        </Frame>
      </Frame>

      {/* Bottom Left: Color System Swatches */}
      <Frame designId="palette-section" name="核心色彩体系" className="absolute left-[64px] top-[582px] w-[636px] h-[314px] bg-[#ffffff] border border-[#e5e7eb] rounded-[16px]">
        <Text designId="palette-title" name="色彩标题" className="absolute left-[28px] top-[24px] w-[320px] h-[24px] text-[15px] leading-[24px] font-semibold text-[#1b1e23]">
          {"核心色彩令牌"}
        </Text>
        <Text designId="palette-sub" name="色彩说明" className="absolute left-[28px] top-[50px] w-[520px] h-[20px] text-[12px] leading-[20px] text-[#656d79]">
          {"沿用 DESIGN.md 状态蓝主色，配合白瓷高光与深蓝阴影构建透明玻璃质感"}
        </Text>

        {/* Swatch 1 */}
        <Rect designId="sw-1" name="色卡 · 操作蓝" className="absolute left-[28px] top-[92px] w-[104px] h-[112px] rounded-[12px] bg-[#356af0]" />
        <Text designId="sw-1-name" name="操作蓝名称" className="absolute left-[28px] top-[214px] w-[104px] h-[20px] text-[12px] leading-[20px] font-semibold text-[#1b1e23]">{"操作蓝"}</Text>
        <Text designId="sw-1-hex" name="操作蓝值" className="absolute left-[28px] top-[236px] w-[104px] h-[18px] text-[11px] leading-[18px] font-mono text-[#656d79]">{"#356AF0"}</Text>

        {/* Swatch 2 */}
        <Rect designId="sw-2" name="色卡 · 天光高光蓝" className="absolute left-[148px] top-[92px] w-[104px] h-[112px] rounded-[12px] bg-[#6192ff]" />
        <Text designId="sw-2-name" name="高光蓝名称" className="absolute left-[148px] top-[214px] w-[104px] h-[20px] text-[12px] leading-[20px] font-semibold text-[#1b1e23]">{"天光高光"}</Text>
        <Text designId="sw-2-hex" name="高光蓝值" className="absolute left-[148px] top-[236px] w-[104px] h-[18px] text-[11px] leading-[18px] font-mono text-[#656d79]">{"#6192FF"}</Text>

        {/* Swatch 3 */}
        <Rect designId="sw-3" name="色卡 · 深钴投影" className="absolute left-[268px] top-[92px] w-[104px] h-[112px] rounded-[12px] bg-[#1c44b8]" />
        <Text designId="sw-3-name" name="深钴名称" className="absolute left-[268px] top-[214px] w-[104px] h-[20px] text-[12px] leading-[20px] font-semibold text-[#1b1e23]">{"深钴阴影"}</Text>
        <Text designId="sw-3-hex" name="深钴值" className="absolute left-[268px] top-[236px] w-[104px] h-[18px] text-[11px] leading-[18px] font-mono text-[#656d79]">{"#1C44B8"}</Text>

        {/* Swatch 4 */}
        <Rect designId="sw-4" name="色卡 · 白瓷底座" className="absolute left-[388px] top-[92px] w-[104px] h-[112px] rounded-[12px] bg-[#ffffff] border border-[#e5e7eb]" />
        <Text designId="sw-4-name" name="白瓷名称" className="absolute left-[388px] top-[214px] w-[104px] h-[20px] text-[12px] leading-[20px] font-semibold text-[#1b1e23]">{"白瓷纯白"}</Text>
        <Text designId="sw-4-hex" name="白瓷值" className="absolute left-[388px] top-[236px] w-[104px] h-[18px] text-[11px] leading-[18px] font-mono text-[#656d79]">{"#FFFFFF"}</Text>

        {/* Swatch 5 */}
        <Rect designId="sw-5" name="色卡 · 浅冰底" className="absolute left-[508px] top-[92px] w-[104px] h-[112px] rounded-[12px] bg-[#e5ecf6] border border-[#d6e0ee]" />
        <Text designId="sw-5-name" name="浅冰名称" className="absolute left-[508px] top-[214px] w-[104px] h-[20px] text-[12px] leading-[20px] font-semibold text-[#1b1e23]">{"浅冰折光"}</Text>
        <Text designId="sw-5-hex" name="浅冰值" className="absolute left-[508px] top-[236px] w-[104px] h-[18px] text-[11px] leading-[18px] font-mono text-[#656d79]">{"#E5ECF6"}</Text>
      </Frame>

      {/* Bottom Right: Horizontal Lockup Preview */}
      <Frame designId="lockup-section" name="横向品牌组合预览" className="absolute left-[728px] top-[582px] w-[648px] h-[314px] bg-[#ffffff] border border-[#e5e7eb] rounded-[16px]">
        <Text designId="lockup-title" name="组合标题" className="absolute left-[28px] top-[24px] w-[320px] h-[24px] text-[15px] leading-[24px] font-semibold text-[#1b1e23]">
          {"横向组合标识（Lockup）"}
        </Text>

        <Frame designId="lockup-light-card" name="浅色组合卡片" className="absolute left-[28px] top-[68px] w-[592px] h-[98px] rounded-[14px] bg-[#fafbfc] border border-[#e5e7eb]">
          <Image designId="lockup-light-mark" name="浅色标志" src="assets/reaui-logo-mark-512.png" className="absolute left-[36px] top-[15px] w-[68px] h-[68px]" />
          <Text designId="lockup-light-rea" name="REA 字标" className="absolute left-[122px] top-[22px] w-[100px] h-[54px] text-[40px] leading-[54px] font-bold tracking-[-1px] text-[#1b1e23]">
            {"REA"}
          </Text>
          <Text designId="lockup-light-ui" name="UI 字标" className="absolute left-[212px] top-[22px] w-[60px] h-[54px] text-[40px] leading-[54px] font-bold tracking-[-1px] text-[#356af0]">
            {"UI"}
          </Text>
        </Frame>

        <Frame designId="lockup-dark-card" name="深色组合卡片" className="absolute left-[28px] top-[184px] w-[592px] h-[98px] rounded-[14px] bg-[#16191f] border border-[#2a303b]">
          <Image designId="lockup-dark-mark" name="深色标志" src="assets/reaui-logo-mark-512.png" className="absolute left-[36px] top-[15px] w-[68px] h-[68px]" />
          <Text designId="lockup-dark-rea" name="深色 REA 字标" className="absolute left-[122px] top-[22px] w-[100px] h-[54px] text-[40px] leading-[54px] font-bold tracking-[-1px] text-[#ffffff]">
            {"REA"}
          </Text>
          <Text designId="lockup-dark-ui" name="深色 UI 字标" className="absolute left-[212px] top-[22px] w-[60px] h-[54px] text-[40px] leading-[54px] font-bold tracking-[-1px] text-[#7fa4ff]">
            {"UI"}
          </Text>
        </Frame>
      </Frame>
    </Frame>
  </Page>
);
