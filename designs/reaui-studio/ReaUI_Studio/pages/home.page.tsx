import { Page, Frame, Rect, Ellipse, Text, Vector, Instance } from '@rea/design';

export default (
<Page id="home" designId="page-root" name="首页 · 工作空间" className="bg-[#e2e5eb]">
<Frame designId="ui-0120" name="首页 · 工作空间 · 1440 × 960" className="absolute left-[0px] top-[0px] w-[1440px] h-[960px] bg-[#ffffff] overflow-hidden">
<Frame designId="ui-0033" name="侧边导航" className="absolute left-[0px] top-[0px] w-[224px] h-[960px] bg-[#f7f8fa] border-r border-[#e5e7eb]">
<Instance designId="ui-0002" name="品牌标记" className="absolute left-[24px] top-[24px]" component="brand-mark" values={{}} />
<Text designId="ui-0001" name="品牌" className="absolute left-[61px] top-[21px] w-[100px] h-[32px] text-[21px] leading-[32px] text-[#191b20] whitespace-nowrap font-bold tracking-[-1px]">{"ReaUI"}</Text>
<Frame designId="ui-0006" name="首页" className="absolute left-[12px] top-[76px] w-[200px] h-[40px] bg-[#eaf0ff] rounded-[10px]">
<Vector designId="ui-0004" name="首页图标" className="absolute left-[13px] top-[11px] w-[18px] h-[18px] fill-none stroke-[#356af0] [stroke-width:1.7] [stroke-linecap:round] [stroke-linejoin:round]" viewBox="0 0 24 24" path={{"anchors":[{"id":"a-0","x":3,"y":10},{"id":"a-1","x":12,"y":3},{"id":"a-2","x":21,"y":10},{"id":"a-3","x":21,"y":21},{"id":"a-4","x":15,"y":21},{"id":"a-5","x":15,"y":14},{"id":"a-6","x":9,"y":14},{"id":"a-7","x":9,"y":21},{"id":"a-8","x":3,"y":21}],"closed":true}} />
<Text designId="ui-0005" name="首页" className="absolute left-[43px] top-[10px] w-[120px] h-[20px] text-[13px] leading-[20px] text-[#2657c8] whitespace-nowrap font-semibold">{"首页"}</Text>
</Frame>
<Frame designId="ui-0009" name="全部项目" className="absolute left-[12px] top-[120px] w-[200px] h-[40px]">
<Vector designId="ui-0007" name="文件夹图标" className="absolute left-[13px] top-[11px] w-[18px] h-[18px] fill-none stroke-[#191b20] [stroke-width:1.7] [stroke-linecap:round] [stroke-linejoin:round]" viewBox="0 0 24 24" path={{"anchors":[{"id":"a-0","x":3,"y":6},{"id":"a-1","x":9,"y":6},{"id":"a-2","x":11,"y":8},{"id":"a-3","x":21,"y":8},{"id":"a-4","x":21,"y":20},{"id":"a-5","x":3,"y":20}],"closed":true,"contours":[{"anchors":[{"id":"a-6","x":3,"y":6},{"id":"a-7","x":3,"y":4},{"id":"a-8","x":9,"y":4},{"id":"a-9","x":11,"y":6},{"id":"a-10","x":21,"y":6},{"id":"a-11","x":21,"y":8}],"closed":false}]}} />
<Text designId="ui-0008" name="全部项目" className="absolute left-[43px] top-[10px] w-[120px] h-[20px] text-[13px] leading-[20px] text-[#30343b] whitespace-nowrap">{"全部项目"}</Text>
<Text designId="studio-1" name="项目总数" className="absolute left-[175px] top-[11px] w-[17px] h-[17px] text-[11px] leading-[17px] text-[#656d79] whitespace-nowrap">{"2"}</Text>
</Frame>
<Frame designId="ui-0012" name="设计系统" className="absolute left-[12px] top-[164px] w-[200px] h-[40px]">
<Vector designId="ui-0010" name="设计系统图标" className="absolute left-[13px] top-[11px] w-[18px] h-[18px] fill-none stroke-[#191b20] [stroke-width:1.7] [stroke-linecap:round] [stroke-linejoin:round]" viewBox="0 0 24 24" path={{"anchors":[{"id":"a-0","x":12,"y":3},{"id":"a-1","x":17,"y":11},{"id":"a-2","x":7,"y":11}],"closed":true,"contours":[{"anchors":[{"id":"a-3","x":3,"y":15},{"id":"a-4","x":10,"y":15},{"id":"a-5","x":10,"y":22},{"id":"a-6","x":3,"y":22}],"closed":true},{"anchors":[{"id":"a-7","x":20,"y":15,"out":[-0.46,0]},{"id":"a-8","x":18.661,"y":15.266,"in":[0.425,-0.176],"out":[-0.425,0.176]},{"id":"a-9","x":17.525,"y":16.025,"in":[0.325,-0.325],"out":[-0.325,0.325]},{"id":"a-10","x":16.766,"y":17.161,"in":[0.176,-0.425],"out":[-0.176,0.425]},{"id":"a-11","x":16.5,"y":18.5,"in":[0,-0.46],"out":[0,0.46]},{"id":"a-12","x":16.766,"y":19.839,"in":[-0.176,-0.425],"out":[0.176,0.425]},{"id":"a-13","x":17.525,"y":20.975,"in":[-0.325,-0.325],"out":[0.325,0.325]},{"id":"a-14","x":18.661,"y":21.734,"in":[-0.425,-0.176],"out":[0.425,0.176]},{"id":"a-15","x":20,"y":22,"in":[-0.46,0],"out":[0.46,0]},{"id":"a-16","x":21.339,"y":21.734,"in":[-0.425,0.176],"out":[0.425,-0.176]},{"id":"a-17","x":22.475,"y":20.975,"in":[-0.325,0.325],"out":[0.325,-0.325]},{"id":"a-18","x":23.234,"y":19.839,"in":[-0.176,0.425],"out":[0.176,-0.425]},{"id":"a-19","x":23.5,"y":18.5,"in":[0,0.46],"out":[0,-0.46]},{"id":"a-20","x":23.234,"y":17.161,"in":[0.176,0.425],"out":[-0.176,-0.425]},{"id":"a-21","x":22.475,"y":16.025,"in":[0.325,0.325],"out":[-0.325,-0.325]},{"id":"a-22","x":21.339,"y":15.266,"in":[0.425,0.176],"out":[-0.425,-0.176]},{"id":"a-23","x":20,"y":15,"in":[0.46,0]}],"closed":false}]}} />
<Text designId="ui-0011" name="设计系统" className="absolute left-[43px] top-[10px] w-[120px] h-[20px] text-[13px] leading-[20px] text-[#30343b] whitespace-nowrap">{"设计系统"}</Text>
</Frame>
<Frame designId="ui-0015" name="模板" className="absolute left-[12px] top-[208px] w-[200px] h-[40px]">
<Vector designId="ui-0013" name="模板图标" className="absolute left-[13px] top-[11px] w-[18px] h-[18px] fill-none stroke-[#191b20] [stroke-width:1.7] [stroke-linecap:round] [stroke-linejoin:round]" viewBox="0 0 24 24" path={{"anchors":[{"id":"a-0","x":3,"y":4},{"id":"a-1","x":21,"y":4},{"id":"a-2","x":21,"y":9},{"id":"a-3","x":3,"y":9}],"closed":true,"contours":[{"anchors":[{"id":"a-4","x":3,"y":13},{"id":"a-5","x":10,"y":13},{"id":"a-6","x":10,"y":21},{"id":"a-7","x":3,"y":21}],"closed":true},{"anchors":[{"id":"a-8","x":14,"y":13},{"id":"a-9","x":21,"y":13},{"id":"a-10","x":21,"y":21},{"id":"a-11","x":14,"y":21}],"closed":true}]}} />
<Text designId="ui-0014" name="模板" className="absolute left-[43px] top-[10px] w-[120px] h-[20px] text-[13px] leading-[20px] text-[#30343b] whitespace-nowrap">{"模板"}</Text>
</Frame>
<Rect designId="ui-0019" name="最近项目分隔线" className="absolute left-[12px] top-[272px] w-[200px] h-[1px] bg-[#e5e7eb]" />
<Vector designId="ui-0020" name="最近图标" className="absolute left-[25px] top-[298px] w-[15px] h-[15px] fill-none stroke-[#656d79] [stroke-width:1.7] [stroke-linecap:round] [stroke-linejoin:round]" viewBox="0 0 24 24" path={{"anchors":[{"id":"a-0","x":12,"y":3,"out":[-1.182,0]},{"id":"a-1","x":8.556,"y":3.685,"in":[1.092,-0.452],"out":[-1.092,0.452]},{"id":"a-2","x":5.636,"y":5.636,"in":[0.836,-0.836],"out":[-0.836,0.836]},{"id":"a-3","x":3.685,"y":8.556,"in":[0.452,-1.092],"out":[-0.452,1.092]},{"id":"a-4","x":3,"y":12,"in":[0,-1.182],"out":[0,1.182]},{"id":"a-5","x":3.685,"y":15.444,"in":[-0.452,-1.092],"out":[0.452,1.092]},{"id":"a-6","x":5.636,"y":18.364,"in":[-0.836,-0.836],"out":[0.836,0.836]},{"id":"a-7","x":8.556,"y":20.315,"in":[-1.092,-0.452],"out":[1.092,0.452]},{"id":"a-8","x":12,"y":21,"in":[-1.182,0],"out":[1.182,0]},{"id":"a-9","x":15.444,"y":20.315,"in":[-1.092,0.452],"out":[1.092,-0.452]},{"id":"a-10","x":18.364,"y":18.364,"in":[-0.836,0.836],"out":[0.836,-0.836]},{"id":"a-11","x":20.315,"y":15.444,"in":[-0.452,1.092],"out":[0.452,-1.092]},{"id":"a-12","x":21,"y":12,"in":[0,1.182],"out":[0,-1.182]},{"id":"a-13","x":20.315,"y":8.556,"in":[0.452,1.092],"out":[-0.452,-1.092]},{"id":"a-14","x":18.364,"y":5.636,"in":[0.836,0.836],"out":[-0.836,-0.836]},{"id":"a-15","x":15.444,"y":3.685,"in":[1.092,0.452],"out":[-1.092,-0.452]},{"id":"a-16","x":12,"y":3,"in":[1.182,0]}],"closed":false,"contours":[{"anchors":[{"id":"a-17","x":12,"y":7},{"id":"a-18","x":12,"y":12},{"id":"a-19","x":16,"y":14}],"closed":false}]}} />
<Text designId="ui-0021" name="最近项目标题" className="absolute left-[50px] top-[297px] w-[116px] h-[17px] text-[11px] leading-[17px] text-[#656d79] whitespace-nowrap">{"最近项目"}</Text>
<Vector designId="ui-0022" name="展开图标" className="absolute left-[184px] top-[299px] w-[13px] h-[13px] fill-none stroke-[#656d79] [stroke-width:1.7] [stroke-linecap:round] [stroke-linejoin:round]" viewBox="0 0 24 24" path={{"anchors":[{"id":"a-0","x":6,"y":9},{"id":"a-1","x":12,"y":15},{"id":"a-2","x":18,"y":9}],"closed":false}} />
<Instance designId="ui-0024" name="音乐项目" className="absolute left-[13px] top-[321px]" component="recent-item" values={{"title":"Orbit FM · 音乐电台"}} />
<Instance designId="ui-0026" name="数据项目" className="absolute left-[13px] top-[357px]" component="recent-item" values={{"title":"运营数据看板"}} />
<Rect designId="ui-0027" name="工作区分隔线" className="absolute left-[12px] top-[888px] w-[200px] h-[1px] bg-[#e5e7eb]" />
<Ellipse designId="ui-0028" name="设备背景" className="absolute left-[22px] top-[905px] w-[32px] h-[32px] bg-[#ffffff]" />
<Vector designId="studio-2" name="设备图标" className="absolute left-[29px] top-[912px] w-[18px] h-[18px] fill-none stroke-[#656d79] [stroke-width:1.7] [stroke-linecap:round] [stroke-linejoin:round]" viewBox="0 0 24 24" path={{"anchors":[{"id":"a-0","x":3,"y":4},{"id":"a-1","x":21,"y":4},{"id":"a-2","x":21,"y":17},{"id":"a-3","x":3,"y":17}],"closed":true,"contours":[{"anchors":[{"id":"a-4","x":12,"y":17},{"id":"a-5","x":12,"y":21}],"closed":false},{"anchors":[{"id":"a-6","x":8,"y":21},{"id":"a-7","x":16,"y":21}],"closed":false}]}} />
<Text designId="ui-0030" name="工作区名称" className="absolute left-[64px] top-[902px] w-[123px] h-[18px] text-[12px] leading-[18px] text-[#191b20] whitespace-nowrap font-medium">{"本地工作空间"}</Text>
<Text designId="ui-0031" name="工作区说明" className="absolute left-[64px] top-[923px] w-[131px] h-[17px] text-[11px] leading-[17px] text-[#656d79] whitespace-nowrap">{"项目保存在此设备"}</Text>
<Vector designId="ui-0016" name="设置图标" className="absolute left-[183px] top-[913px] w-[17px] h-[17px] fill-none stroke-[#656d79] [stroke-width:1.7] [stroke-linecap:round] [stroke-linejoin:round]" viewBox="0 0 24 24" path={{"anchors":[{"id":"a-0","x":3,"y":6},{"id":"a-1","x":9,"y":6}],"closed":false,"contours":[{"anchors":[{"id":"a-2","x":13,"y":6},{"id":"a-3","x":21,"y":6}],"closed":false},{"anchors":[{"id":"a-4","x":3,"y":12},{"id":"a-5","x":15,"y":12}],"closed":false},{"anchors":[{"id":"a-6","x":19,"y":12},{"id":"a-7","x":21,"y":12}],"closed":false},{"anchors":[{"id":"a-8","x":3,"y":18},{"id":"a-9","x":5,"y":18}],"closed":false},{"anchors":[{"id":"a-10","x":9,"y":18},{"id":"a-11","x":21,"y":18}],"closed":false},{"anchors":[{"id":"a-12","x":9,"y":3},{"id":"a-13","x":9,"y":9}],"closed":false},{"anchors":[{"id":"a-14","x":15,"y":9},{"id":"a-15","x":15,"y":15}],"closed":false},{"anchors":[{"id":"a-16","x":5,"y":15},{"id":"a-17","x":5,"y":21}],"closed":false}]}} />
</Frame>
<Frame designId="ui-0039" name="工作空间操作栏" className="absolute left-[271px] top-[0px] w-[1122px] h-[72px]">
<Frame designId="search" name="搜索项目" className="absolute left-[0px] top-[19px] w-[260px] h-[34px] bg-[#f1f3f6] rounded-full">
<Vector designId="studio-3" name="搜索图标" className="absolute left-[13px] top-[9px] w-[16px] h-[16px] fill-none stroke-[#656d79] [stroke-width:1.7] [stroke-linecap:round] [stroke-linejoin:round]" viewBox="0 0 24 24" path={{"anchors":[{"id":"a-0","x":10,"y":3,"out":[-0.919,0]},{"id":"a-1","x":7.321,"y":3.533,"in":[0.849,-0.352],"out":[-0.849,0.352]},{"id":"a-2","x":5.05,"y":5.05,"in":[0.65,-0.65],"out":[-0.65,0.65]},{"id":"a-3","x":3.533,"y":7.321,"in":[0.352,-0.849],"out":[-0.352,0.849]},{"id":"a-4","x":3,"y":10,"in":[0,-0.919],"out":[0,0.919]},{"id":"a-5","x":3.533,"y":12.679,"in":[-0.352,-0.849],"out":[0.352,0.849]},{"id":"a-6","x":5.05,"y":14.95,"in":[-0.65,-0.65],"out":[0.65,0.65]},{"id":"a-7","x":7.321,"y":16.467,"in":[-0.849,-0.352],"out":[0.849,0.352]},{"id":"a-8","x":10,"y":17,"in":[-0.919,0],"out":[0.919,0]},{"id":"a-9","x":12.679,"y":16.467,"in":[-0.849,0.352],"out":[0.849,-0.352]},{"id":"a-10","x":14.95,"y":14.95,"in":[-0.65,0.65],"out":[0.65,-0.65]},{"id":"a-11","x":16.467,"y":12.679,"in":[-0.352,0.849],"out":[0.352,-0.849]},{"id":"a-12","x":17,"y":10,"in":[0,0.919],"out":[0,-0.919]},{"id":"a-13","x":16.467,"y":7.321,"in":[0.352,0.849],"out":[-0.352,-0.849]},{"id":"a-14","x":14.95,"y":5.05,"in":[0.65,0.65],"out":[-0.65,-0.65]},{"id":"a-15","x":12.679,"y":3.533,"in":[0.849,0.352],"out":[-0.849,-0.352]},{"id":"a-16","x":10,"y":3,"in":[0.919,0]}],"closed":false,"contours":[{"anchors":[{"id":"a-17","x":15,"y":15},{"id":"a-18","x":21,"y":21}],"closed":false}]}} />
<Text designId="ui-0034" name="搜索提示" className="absolute left-[37px] top-[7px] w-[145px] h-[20px] text-[13px] leading-[20px] text-[#656d79] whitespace-nowrap">{"搜索项目"}</Text>
<Text designId="ui-0036" name="快捷键" className="absolute left-[220px] top-[9px] w-[36px] h-[17px] text-[11px] leading-[17px] text-[#656d79] whitespace-nowrap">{"⌘ K"}</Text>
</Frame>
<Vector designId="theme" name="深色模式图标" className="absolute left-[874px] top-[27px] w-[18px] h-[18px] fill-none stroke-[#656d79] [stroke-width:1.7] [stroke-linecap:round] [stroke-linejoin:round]" viewBox="0 0 24 24" path={{"anchors":[{"id":"a-0","x":21,"y":13,"out":[-0.674,0.08],"in":[-0.133,1.114]},{"id":"a-1","x":18.971,"y":13.011,"in":[0.675,0.073],"out":[-0.675,-0.073]},{"id":"a-2","x":16.991,"y":12.567,"in":[0.641,0.222],"out":[-0.641,-0.222]},{"id":"a-3","x":15.161,"y":11.691,"in":[0.575,0.36],"out":[-0.575,-0.36]},{"id":"a-4","x":13.573,"y":10.427,"in":[0.48,0.48],"out":[-0.48,-0.48]},{"id":"a-5","x":12.309,"y":8.839,"in":[0.36,0.575],"out":[-0.36,-0.575]},{"id":"a-6","x":11.433,"y":7.009,"in":[0.222,0.641],"out":[-0.222,-0.641]},{"id":"a-7","x":10.989,"y":5.029,"in":[0.073,0.675],"out":[-0.073,-0.675]},{"id":"a-8","x":11,"y":3,"in":[-0.08,0.674],"out":[-1.114,0.133]},{"id":"a-9","x":7.817,"y":4.002,"in":[0.989,-0.529],"out":[-0.989,0.529]},{"id":"a-10","x":5.217,"y":6.095,"in":[0.728,-0.854],"out":[-0.728,0.854]},{"id":"a-11","x":3.559,"y":8.991,"in":[0.367,-1.06],"out":[-0.367,1.06]},{"id":"a-12","x":3.07,"y":12.292,"in":[-0.044,-1.121],"out":[0.044,1.121]},{"id":"a-13","x":3.818,"y":15.545,"in":[-0.45,-1.028],"out":[0.45,1.028]},{"id":"a-14","x":5.699,"y":18.301,"in":[-0.793,-0.793],"out":[0.793,0.793]},{"id":"a-15","x":8.455,"y":20.182,"in":[-1.028,-0.45],"out":[1.028,0.45]},{"id":"a-16","x":11.708,"y":20.93,"in":[-1.121,-0.044],"out":[1.121,0.044]},{"id":"a-17","x":15.009,"y":20.441,"in":[-1.06,0.367],"out":[1.06,-0.367]},{"id":"a-18","x":17.905,"y":18.783,"in":[-0.854,0.728],"out":[0.854,-0.728]},{"id":"a-19","x":19.998,"y":16.183,"in":[-0.529,0.989],"out":[0.529,-0.989]}],"closed":true}} />
<Frame designId="open" name="打开文件" className="absolute left-[910px] top-[19px] w-[96px] h-[34px] border border-[#e5e7eb] rounded-full">
<Vector designId="studio-4" name="文件夹图标" className="absolute left-[12px] top-[9px] w-[16px] h-[16px] fill-none stroke-[#191b20] [stroke-width:1.7] [stroke-linecap:round] [stroke-linejoin:round]" viewBox="0 0 24 24" path={{"anchors":[{"id":"a-0","x":3,"y":6},{"id":"a-1","x":9,"y":6},{"id":"a-2","x":11,"y":8},{"id":"a-3","x":21,"y":8},{"id":"a-4","x":21,"y":20},{"id":"a-5","x":3,"y":20}],"closed":true,"contours":[{"anchors":[{"id":"a-6","x":3,"y":6},{"id":"a-7","x":3,"y":4},{"id":"a-8","x":9,"y":4},{"id":"a-9","x":11,"y":6},{"id":"a-10","x":21,"y":6},{"id":"a-11","x":21,"y":8}],"closed":false}]}} />
<Text designId="studio-5" name="打开文件" className="absolute left-[36px] top-[8px] w-[55px] h-[18px] text-[12px] leading-[18px] text-[#30343b] whitespace-nowrap">{"打开文件"}</Text>
</Frame>
<Frame designId="new" name="新建项目" className="absolute left-[1016px] top-[19px] w-[106px] h-[34px] bg-[#356af0] rounded-full">
<Vector designId="studio-6" name="添加图标" className="absolute left-[15px] top-[9px] w-[16px] h-[16px] fill-none stroke-[#ffffff] [stroke-width:1.7] [stroke-linecap:round] [stroke-linejoin:round]" viewBox="0 0 24 24" path={{"anchors":[{"id":"a-0","x":12,"y":5},{"id":"a-1","x":12,"y":19}],"closed":false,"contours":[{"anchors":[{"id":"a-2","x":5,"y":12},{"id":"a-3","x":19,"y":12}],"closed":false}]}} />
<Text designId="studio-7" name="新建项目" className="absolute left-[39px] top-[8px] w-[65px] h-[18px] text-[12px] leading-[18px] text-[#ffffff] whitespace-nowrap">{"新建项目"}</Text>
</Frame>
</Frame>
<Frame designId="ui-0072" name="灵感输入与建议" className="absolute left-[271px] top-[72px] w-[1122px] h-[413px] rounded-[24px] bg-[linear-gradient(22deg,#deeaff,#edf0ff_32%,#fafbfc_62%,#deeeff)]">
<Frame designId="bloom" name="花朵选区" className="absolute left-[21px] top-[62px] w-[164px] h-[164px] scale-[1]">
<Frame designId="flower" name="蓝色花朵" className="absolute left-[11px] top-[11px] w-[142px] h-[142px] rotate-[-15deg]">
<Rect designId="flower-edge" name="蓝色选框" className="absolute left-[12px] top-[12px] w-[118px] h-[118px]  border border-[#356af0]" />
<Instance designId="flower-handle-0" name="选框控制点 1" className="absolute left-[9px] top-[9px]" component="handle" values={{}} />
<Instance designId="flower-handle-1" name="选框控制点 2" className="absolute left-[127px] top-[9px]" component="handle" values={{}} />
<Instance designId="flower-handle-2" name="选框控制点 3" className="absolute left-[9px] top-[127px]" component="handle" values={{}} />
<Instance designId="flower-handle-3" name="选框控制点 4" className="absolute left-[127px] top-[127px]" component="handle" values={{}} />
<Frame designId="petal-0" name="花瓣方向 1" className="absolute left-[12px] top-[12px] w-[118px] h-[118px] rotate-[0deg]">
<Instance designId="bloom-0" name="花瓣 1" className="absolute left-[43px] top-[0px]" component="petal" values={{}} />
</Frame>
<Frame designId="petal-1" name="花瓣方向 2" className="absolute left-[12px] top-[12px] w-[118px] h-[118px] rotate-[45deg]">
<Instance designId="bloom-1" name="花瓣 2" className="absolute left-[43px] top-[0px]" component="petal" values={{}} />
</Frame>
<Frame designId="petal-2" name="花瓣方向 3" className="absolute left-[12px] top-[12px] w-[118px] h-[118px] rotate-[90deg]">
<Instance designId="bloom-2" name="花瓣 3" className="absolute left-[43px] top-[0px]" component="petal" values={{}} />
</Frame>
<Frame designId="petal-3" name="花瓣方向 4" className="absolute left-[12px] top-[12px] w-[118px] h-[118px] rotate-[135deg]">
<Instance designId="bloom-3" name="花瓣 4" className="absolute left-[43px] top-[0px]" component="petal" values={{}} />
</Frame>
<Frame designId="petal-4" name="花瓣方向 5" className="absolute left-[12px] top-[12px] w-[118px] h-[118px] rotate-[180deg]">
<Instance designId="bloom-4" name="花瓣 5" className="absolute left-[43px] top-[0px]" component="petal" values={{}} />
</Frame>
<Frame designId="petal-5" name="花瓣方向 6" className="absolute left-[12px] top-[12px] w-[118px] h-[118px] rotate-[225deg]">
<Instance designId="bloom-5" name="花瓣 6" className="absolute left-[43px] top-[0px]" component="petal" values={{}} />
</Frame>
<Frame designId="petal-6" name="花瓣方向 7" className="absolute left-[12px] top-[12px] w-[118px] h-[118px] rotate-[270deg]">
<Instance designId="bloom-6" name="花瓣 7" className="absolute left-[43px] top-[0px]" component="petal" values={{}} />
</Frame>
<Frame designId="petal-7" name="花瓣方向 8" className="absolute left-[12px] top-[12px] w-[118px] h-[118px] rotate-[315deg]">
<Instance designId="bloom-7" name="花瓣 8" className="absolute left-[43px] top-[0px]" component="petal" values={{}} />
</Frame>
<Ellipse designId="flower-center" name="花蕊" className="absolute left-[49px] top-[49px] w-[44px] h-[44px]  bg-[radial-gradient(circle_at_35%_25%,#ffffff,#eaf3ff_56%,#9fc4ff)]" />
<Vector designId="flower-smile" name="微笑图标" className="absolute left-[55px] top-[55px] w-[32px] h-[32px] fill-none stroke-[#173c92] [stroke-width:1.7] [stroke-linecap:round] [stroke-linejoin:round]" viewBox="0 0 24 24" path={{"anchors":[{"id":"a-0","x":6,"y":6},{"id":"a-1","x":6,"y":9}],"closed":false,"contours":[{"anchors":[{"id":"a-2","x":18,"y":6},{"id":"a-3","x":18,"y":9}],"closed":false},{"anchors":[{"id":"a-4","x":4,"y":14,"out":[5.333,6]},{"id":"a-5","x":20,"y":14,"in":[-5.333,6]}],"closed":false}]}} />
</Frame>
<Vector designId="flower-cursor" name="选择图标" className="absolute left-[122px] top-[118px] w-[42px] h-[42px] fill-[#191b20] stroke-[#191b20] [stroke-width:1.7] [stroke-linecap:round] [stroke-linejoin:round]" viewBox="0 0 24 24" path={{"anchors":[{"id":"a-0","x":4,"y":3},{"id":"a-1","x":20,"y":12},{"id":"a-2","x":13,"y":14},{"id":"a-3","x":10,"y":21}],"closed":true}} />
</Frame>
<Frame designId="coil" name="立体圆环" className="absolute left-[935px] top-[181px] w-[164px] h-[164px]">
<Frame designId="coil-parts" name="环片组" className="absolute left-[0px] top-[0px] w-[164px] h-[164px] rotate-[34deg]">
<Frame designId="studio-9" name="环片段 1" className="absolute left-[21px] top-[28px] w-[86px] h-[51px]">
<Ellipse designId="coil-0" name="环片 1" className="absolute absolute left-[36px] top-[0px] w-[50px] h-[36px] rotate-[237deg] bg-[linear-gradient(100deg,#193da9,#356af0_32%,#d2eaff_84%,#497bff)] border border-[#4778e6]" />
<Ellipse designId="coil-1" name="环片 2" className="absolute absolute left-[30px] top-[0px] w-[50px] h-[36px] rotate-[229deg] bg-[linear-gradient(100deg,#193da9,#356af0_32%,#d2eaff_84%,#497bff)] border border-[#4778e6]" />
<Ellipse designId="coil-2" name="环片 3" className="absolute absolute left-[24px] top-[1px] w-[50px] h-[36px] rotate-[222deg] bg-[linear-gradient(100deg,#193da9,#356af0_32%,#d2eaff_84%,#497bff)] border border-[#4778e6]" />
<Ellipse designId="coil-3" name="环片 4" className="absolute absolute left-[18px] top-[3px] w-[50px] h-[36px] rotate-[214deg] bg-[linear-gradient(100deg,#193da9,#356af0_32%,#d2eaff_84%,#497bff)] border border-[#4778e6]" />
<Ellipse designId="coil-4" name="环片 5" className="absolute absolute left-[13px] top-[5px] w-[50px] h-[36px] rotate-[206deg] bg-[linear-gradient(100deg,#193da9,#356af0_32%,#d2eaff_84%,#497bff)] border border-[#4778e6]" />
<Ellipse designId="coil-5" name="环片 6" className="absolute absolute left-[8px] top-[8px] w-[50px] h-[36px] rotate-[199deg] bg-[linear-gradient(100deg,#193da9,#356af0_32%,#d2eaff_84%,#497bff)] border border-[#4778e6]" />
<Ellipse designId="coil-6" name="环片 7" className="absolute absolute left-[4px] top-[11px] w-[50px] h-[36px] rotate-[191deg] bg-[linear-gradient(100deg,#193da9,#356af0_32%,#d2eaff_84%,#497bff)] border border-[#4778e6]" />
<Ellipse designId="coil-7" name="环片 8" className="absolute absolute left-[0px] top-[15px] w-[50px] h-[36px] rotate-[183deg] bg-[linear-gradient(100deg,#193da9,#356af0_32%,#d2eaff_84%,#497bff)] border border-[#4778e6]" />
</Frame>
<Frame designId="studio-10" name="环片段 2" className="absolute left-[12px] top-[47px] w-[56px] h-[68px]">
<Ellipse designId="coil-8" name="环片 9" className="absolute absolute left-[6px] top-[0px] w-[50px] h-[36px] rotate-[176deg] bg-[linear-gradient(100deg,#193da9,#356af0_32%,#d2eaff_84%,#497bff)] border border-[#4778e6]" />
<Ellipse designId="coil-9" name="环片 10" className="absolute absolute left-[3px] top-[4px] w-[50px] h-[36px] rotate-[168deg] bg-[linear-gradient(100deg,#193da9,#356af0_32%,#d2eaff_84%,#497bff)] border border-[#4778e6]" />
<Ellipse designId="coil-10" name="环片 11" className="absolute absolute left-[1px] top-[9px] w-[50px] h-[36px] rotate-[160deg] bg-[linear-gradient(100deg,#193da9,#356af0_32%,#d2eaff_84%,#497bff)] border border-[#4778e6]" />
<Ellipse designId="coil-11" name="环片 12" className="absolute absolute left-[0px] top-[13px] w-[50px] h-[36px] rotate-[153deg] bg-[linear-gradient(100deg,#193da9,#356af0_32%,#d2eaff_84%,#497bff)] border border-[#4778e6]" />
<Ellipse designId="coil-12" name="环片 13" className="absolute absolute left-[0px] top-[18px] w-[50px] h-[36px] rotate-[145deg] bg-[linear-gradient(100deg,#193da9,#356af0_32%,#d2eaff_84%,#497bff)] border border-[#4778e6]" />
<Ellipse designId="coil-13" name="环片 14" className="absolute absolute left-[1px] top-[23px] w-[50px] h-[36px] rotate-[137deg] bg-[linear-gradient(100deg,#193da9,#356af0_32%,#d2eaff_84%,#497bff)] border border-[#4778e6]" />
<Ellipse designId="coil-14" name="环片 15" className="absolute absolute left-[2px] top-[28px] w-[50px] h-[36px] rotate-[130deg] bg-[linear-gradient(100deg,#193da9,#356af0_32%,#d2eaff_84%,#497bff)] border border-[#4778e6]" />
<Ellipse designId="coil-15" name="环片 16" className="absolute absolute left-[4px] top-[32px] w-[50px] h-[36px] rotate-[122deg] bg-[linear-gradient(100deg,#193da9,#356af0_32%,#d2eaff_84%,#497bff)] border border-[#4778e6]" />
</Frame>
<Frame designId="studio-11" name="环片段 3" className="absolute left-[19px] top-[83px] w-[85px] h-[53px]">
<Ellipse designId="coil-16" name="环片 17" className="absolute absolute left-[0px] top-[0px] w-[50px] h-[36px] rotate-[114deg] bg-[linear-gradient(100deg,#193da9,#356af0_32%,#d2eaff_84%,#497bff)] border border-[#4778e6]" />
<Ellipse designId="coil-17" name="环片 18" className="absolute absolute left-[4px] top-[4px] w-[50px] h-[36px] rotate-[107deg] bg-[linear-gradient(100deg,#193da9,#356af0_32%,#d2eaff_84%,#497bff)] border border-[#4778e6]" />
<Ellipse designId="coil-18" name="环片 19" className="absolute absolute left-[8px] top-[8px] w-[50px] h-[36px] rotate-[99deg] bg-[linear-gradient(100deg,#193da9,#356af0_32%,#d2eaff_84%,#497bff)] border border-[#4778e6]" />
<Ellipse designId="coil-19" name="环片 20" className="absolute absolute left-[13px] top-[11px] w-[50px] h-[36px] rotate-[91deg] bg-[linear-gradient(100deg,#193da9,#356af0_32%,#d2eaff_84%,#497bff)] border border-[#4778e6]" />
<Ellipse designId="coil-20" name="环片 21" className="absolute absolute left-[18px] top-[13px] w-[50px] h-[36px] rotate-[84deg] bg-[linear-gradient(100deg,#193da9,#356af0_32%,#d2eaff_84%,#497bff)] border border-[#4778e6]" />
<Ellipse designId="coil-21" name="环片 22" className="absolute absolute left-[23px] top-[15px] w-[50px] h-[36px] rotate-[76deg] bg-[linear-gradient(100deg,#193da9,#356af0_32%,#d2eaff_84%,#497bff)] border border-[#4778e6]" />
<Ellipse designId="coil-22" name="环片 23" className="absolute absolute left-[29px] top-[16px] w-[50px] h-[36px] rotate-[68deg] bg-[linear-gradient(100deg,#193da9,#356af0_32%,#d2eaff_84%,#497bff)] border border-[#4778e6]" />
<Ellipse designId="coil-23" name="环片 24" className="absolute absolute left-[35px] top-[17px] w-[50px] h-[36px] rotate-[61deg] bg-[linear-gradient(100deg,#193da9,#356af0_32%,#d2eaff_84%,#497bff)] border border-[#4778e6]" />
</Frame>
<Frame designId="studio-12" name="环片段 4" className="absolute left-[60px] top-[83px] w-[85px] h-[53px]">
<Ellipse designId="coil-24" name="环片 25" className="absolute absolute left-[0px] top-[17px] w-[50px] h-[36px] rotate-[53deg] bg-[linear-gradient(100deg,#193da9,#356af0_32%,#d2eaff_84%,#497bff)] border border-[#4778e6]" />
<Ellipse designId="coil-25" name="环片 26" className="absolute absolute left-[6px] top-[16px] w-[50px] h-[36px] rotate-[46deg] bg-[linear-gradient(100deg,#193da9,#356af0_32%,#d2eaff_84%,#497bff)] border border-[#4778e6]" />
<Ellipse designId="coil-26" name="环片 27" className="absolute absolute left-[12px] top-[15px] w-[50px] h-[36px] rotate-[38deg] bg-[linear-gradient(100deg,#193da9,#356af0_32%,#d2eaff_84%,#497bff)] border border-[#4778e6]" />
<Ellipse designId="coil-27" name="环片 28" className="absolute absolute left-[17px] top-[13px] w-[50px] h-[36px] rotate-[30deg] bg-[linear-gradient(100deg,#193da9,#356af0_32%,#d2eaff_84%,#497bff)] border border-[#4778e6]" />
<Ellipse designId="coil-28" name="环片 29" className="absolute absolute left-[22px] top-[11px] w-[50px] h-[36px] rotate-[23deg] bg-[linear-gradient(100deg,#193da9,#356af0_32%,#d2eaff_84%,#497bff)] border border-[#4778e6]" />
<Ellipse designId="coil-29" name="环片 30" className="absolute absolute left-[27px] top-[8px] w-[50px] h-[36px] rotate-[15deg] bg-[linear-gradient(100deg,#193da9,#356af0_32%,#d2eaff_84%,#497bff)] border border-[#4778e6]" />
<Ellipse designId="coil-30" name="环片 31" className="absolute absolute left-[31px] top-[4px] w-[50px] h-[36px] rotate-[7deg] bg-[linear-gradient(100deg,#193da9,#356af0_32%,#d2eaff_84%,#497bff)] border border-[#4778e6]" />
<Ellipse designId="coil-31" name="环片 32" className="absolute absolute left-[35px] top-[0px] w-[50px] h-[36px] rotate-[0deg] bg-[linear-gradient(100deg,#193da9,#356af0_32%,#d2eaff_84%,#497bff)] border border-[#4778e6]" />
</Frame>
<Frame designId="studio-13" name="环片段 5" className="absolute left-[96px] top-[47px] w-[56px] h-[68px]">
<Ellipse designId="coil-32" name="环片 33" className="absolute absolute left-[2px] top-[32px] w-[50px] h-[36px] rotate-[-8deg] bg-[linear-gradient(100deg,#193da9,#356af0_32%,#d2eaff_84%,#497bff)] border border-[#4778e6]" />
<Ellipse designId="coil-33" name="环片 34" className="absolute absolute left-[4px] top-[28px] w-[50px] h-[36px] rotate-[-16deg] bg-[linear-gradient(100deg,#193da9,#356af0_32%,#d2eaff_84%,#497bff)] border border-[#4778e6]" />
<Ellipse designId="coil-34" name="环片 35" className="absolute absolute left-[5px] top-[23px] w-[50px] h-[36px] rotate-[-23deg] bg-[linear-gradient(100deg,#193da9,#356af0_32%,#d2eaff_84%,#497bff)] border border-[#4778e6]" />
<Ellipse designId="coil-35" name="环片 36" className="absolute absolute left-[6px] top-[18px] w-[50px] h-[36px] rotate-[-31deg] bg-[linear-gradient(100deg,#193da9,#356af0_32%,#d2eaff_84%,#497bff)] border border-[#4778e6]" />
<Ellipse designId="coil-36" name="环片 37" className="absolute absolute left-[6px] top-[13px] w-[50px] h-[36px] rotate-[-39deg] bg-[linear-gradient(100deg,#193da9,#356af0_32%,#d2eaff_84%,#497bff)] border border-[#4778e6]" />
<Ellipse designId="coil-37" name="环片 38" className="absolute absolute left-[5px] top-[9px] w-[50px] h-[36px] rotate-[-46deg] bg-[linear-gradient(100deg,#193da9,#356af0_32%,#d2eaff_84%,#497bff)] border border-[#4778e6]" />
<Ellipse designId="coil-38" name="环片 39" className="absolute absolute left-[3px] top-[4px] w-[50px] h-[36px] rotate-[-54deg] bg-[linear-gradient(100deg,#193da9,#356af0_32%,#d2eaff_84%,#497bff)] border border-[#4778e6]" />
<Ellipse designId="coil-39" name="环片 40" className="absolute absolute left-[0px] top-[0px] w-[50px] h-[36px] rotate-[-62deg] bg-[linear-gradient(100deg,#193da9,#356af0_32%,#d2eaff_84%,#497bff)] border border-[#4778e6]" />
</Frame>
<Frame designId="studio-14" name="环片段 6" className="absolute left-[57px] top-[28px] w-[86px] h-[51px]">
<Ellipse designId="coil-40" name="环片 41" className="absolute absolute left-[36px] top-[15px] w-[50px] h-[36px] rotate-[-69deg] bg-[linear-gradient(100deg,#193da9,#356af0_32%,#d2eaff_84%,#497bff)] border border-[#4778e6]" />
<Ellipse designId="coil-41" name="环片 42" className="absolute absolute left-[32px] top-[11px] w-[50px] h-[36px] rotate-[-77deg] bg-[linear-gradient(100deg,#193da9,#356af0_32%,#d2eaff_84%,#497bff)] border border-[#4778e6]" />
<Ellipse designId="coil-42" name="环片 43" className="absolute absolute left-[28px] top-[8px] w-[50px] h-[36px] rotate-[-85deg] bg-[linear-gradient(100deg,#193da9,#356af0_32%,#d2eaff_84%,#497bff)] border border-[#4778e6]" />
<Ellipse designId="coil-43" name="环片 44" className="absolute absolute left-[23px] top-[5px] w-[50px] h-[36px] rotate-[-92deg] bg-[linear-gradient(100deg,#193da9,#356af0_32%,#d2eaff_84%,#497bff)] border border-[#4778e6]" />
<Ellipse designId="coil-44" name="环片 45" className="absolute absolute left-[18px] top-[3px] w-[50px] h-[36px] rotate-[-100deg] bg-[linear-gradient(100deg,#193da9,#356af0_32%,#d2eaff_84%,#497bff)] border border-[#4778e6]" />
<Ellipse designId="coil-45" name="环片 46" className="absolute absolute left-[12px] top-[1px] w-[50px] h-[36px] rotate-[-108deg] bg-[linear-gradient(100deg,#193da9,#356af0_32%,#d2eaff_84%,#497bff)] border border-[#4778e6]" />
<Ellipse designId="coil-46" name="环片 47" className="absolute absolute left-[6px] top-[0px] w-[50px] h-[36px] rotate-[-115deg] bg-[linear-gradient(100deg,#193da9,#356af0_32%,#d2eaff_84%,#497bff)] border border-[#4778e6]" />
<Ellipse designId="coil-47" name="环片 48" className="absolute absolute left-[0px] top-[0px] w-[50px] h-[36px] rotate-[-123deg] bg-[linear-gradient(100deg,#193da9,#356af0_32%,#d2eaff_84%,#497bff)] border border-[#4778e6]" />
</Frame>
</Frame>
<Vector designId="coil-spark" name="星芒图标" className="absolute left-[7px] top-[93px] w-[57px] h-[57px] fill-[#a688ff] stroke-[#a688ff] [stroke-width:1.7] [stroke-linecap:round] [stroke-linejoin:round]" viewBox="0 0 24 24" path={{"anchors":[{"id":"a-0","x":12,"y":1,"out":[0.667,6],"in":[-1.333,6]},{"id":"a-1","x":23,"y":12,"in":[-6.667,-1.333],"out":[-6.667,0.667]},{"id":"a-2","x":12,"y":23,"in":[0.667,-6.667],"out":[-0.667,-6.667]},{"id":"a-3","x":1,"y":12,"in":[6.667,0.667],"out":[6,-1.333]}],"closed":true}} />
</Frame>
<Text designId="ui-0042" name="首页标题" className="absolute left-[280px] top-[66px] w-[570px] h-[48px] text-[32px] leading-[48px] text-[#191b20] whitespace-nowrap font-semibold text-center">{"今天想设计什么？"}</Text>
<Frame designId="ui-0057" name="需求输入区" className="absolute left-[196px] top-[136px] w-[730px] h-[156px] bg-[#ffffff] rounded-[21px] shadow-[0_3px_14px_rgba(20,30,55,0.09)]">
<Text designId="ui-0044" name="输入提示" className="absolute left-[20px] top-[18px] w-[550px] h-[21px] text-[14px] leading-[21px] text-[#656d79] whitespace-nowrap">{"描述你想要的界面，或添加设计文件作为参考…"}</Text>
<Frame designId="studio-15" name="添加上下文" className="absolute left-[16px] top-[107px] w-[34px] h-[34px]">
<Ellipse designId="add-bg" name="附件按钮" className="absolute absolute left-[0px] top-[0px] w-[34px] h-[34px] bg-[#ffffff] border border-[#e5e7eb]" />
<Vector designId="ui-0045" name="添加图标" className="absolute absolute left-[7px] top-[7px] w-[20px] h-[20px] fill-none stroke-[#656d79] [stroke-width:1.7] [stroke-linecap:round] [stroke-linejoin:round]" viewBox="0 0 24 24" path={{"anchors":[{"id":"a-0","x":12,"y":5},{"id":"a-1","x":12,"y":19}],"closed":false,"contours":[{"anchors":[{"id":"a-2","x":5,"y":12},{"id":"a-3","x":19,"y":12}],"closed":false}]}} />
</Frame>
<Frame designId="studio-16" name="设计系统" className="absolute left-[59px] top-[107px] w-[87px] h-[34px]">
<Rect designId="studio-8" name="设计系统背景" className="absolute absolute left-[0px] top-[0px] w-[87px] h-[34px] bg-[#f8f8f8] rounded-full" />
<Vector designId="ui-0047" name="调色板图标" className="absolute absolute left-[11px] top-[9px] w-[16px] h-[16px] fill-none stroke-[#656d79] [stroke-width:1.7] [stroke-linecap:round] [stroke-linejoin:round]" viewBox="0 0 24 24" path={{"anchors":[{"id":"a-0","x":12,"y":2,"out":[-1.313,0],"in":[11,0]},{"id":"a-1","x":8.173,"y":2.761,"in":[1.213,-0.503],"out":[-1.213,0.503]},{"id":"a-2","x":4.929,"y":4.929,"in":[0.929,-0.929],"out":[-0.929,0.929]},{"id":"a-3","x":2.761,"y":8.173,"in":[0.503,-1.213],"out":[-0.503,1.213]},{"id":"a-4","x":2,"y":12,"in":[0,-1.313],"out":[0,1.313]},{"id":"a-5","x":2.761,"y":15.827,"in":[-0.503,-1.213],"out":[0.503,1.213]},{"id":"a-6","x":4.929,"y":19.071,"in":[-0.929,-0.929],"out":[0.929,0.929]},{"id":"a-7","x":8.173,"y":21.239,"in":[-1.213,-0.503],"out":[1.213,0.503]},{"id":"a-8","x":12,"y":22,"in":[-1.313,0],"out":[3,0]},{"id":"a-9","x":15,"y":16,"in":[-4,0]},{"id":"a-10","x":17,"y":16,"out":[7,0]}],"closed":true,"contours":[{"anchors":[{"id":"a-12","x":6,"y":11},{"id":"a-13","x":7,"y":11}],"closed":false},{"anchors":[{"id":"a-14","x":10,"y":7},{"id":"a-15","x":11,"y":7}],"closed":false},{"anchors":[{"id":"a-16","x":15,"y":7},{"id":"a-17","x":16,"y":7}],"closed":false},{"anchors":[{"id":"a-18","x":17,"y":11},{"id":"a-19","x":18,"y":11}],"closed":false}]}} />
<Text designId="ui-0048" name="设计系统" className="absolute absolute left-[35px] top-[8px] w-[50px] h-[18px] text-[12px] leading-[18px] text-[#30343b] whitespace-nowrap">{"REA UI"}</Text>
</Frame>
<Frame designId="studio-17" name="工作目录" className="absolute left-[165px] top-[115px] w-[89px] h-[18px]">
<Vector designId="ui-0050" name="文件夹图标" className="absolute absolute left-[0px] top-[1px] w-[16px] h-[16px] fill-none stroke-[#656d79] [stroke-width:1.7] [stroke-linecap:round] [stroke-linejoin:round]" viewBox="0 0 24 24" path={{"anchors":[{"id":"a-0","x":3,"y":6},{"id":"a-1","x":9,"y":6},{"id":"a-2","x":11,"y":8},{"id":"a-3","x":21,"y":8},{"id":"a-4","x":21,"y":20},{"id":"a-5","x":3,"y":20}],"closed":true,"contours":[{"anchors":[{"id":"a-6","x":3,"y":6},{"id":"a-7","x":3,"y":4},{"id":"a-8","x":9,"y":4},{"id":"a-9","x":11,"y":6},{"id":"a-10","x":21,"y":6},{"id":"a-11","x":21,"y":8}],"closed":false}]}} />
<Text designId="ui-0051" name="目录选择" className="absolute absolute left-[22px] top-[0px] w-[53px] h-[18px] text-[12px] leading-[18px] text-[#656d79] whitespace-nowrap">{"工作目录"}</Text>
<Vector designId="ui-0052" name="展开图标" className="absolute absolute left-[75px] top-[2px] w-[14px] h-[14px] fill-none stroke-[#656d79] [stroke-width:1.7] [stroke-linecap:round] [stroke-linejoin:round]" viewBox="0 0 24 24" path={{"anchors":[{"id":"a-0","x":6,"y":9},{"id":"a-1","x":12,"y":15},{"id":"a-2","x":18,"y":9}],"closed":false}} />
</Frame>
<Frame designId="studio-18" name="模型和生成" className="absolute left-[594px] top-[107px] w-[118px] h-[34px]">
<Ellipse designId="ui-0037" name="本地连接状态" className="absolute absolute left-[0px] top-[13px] w-[7px] h-[7px] bg-[#36a362]" />
<Text designId="ui-0053" name="模型选择" className="absolute absolute left-[14px] top-[8px] w-[66px] h-[18px] text-[12px] leading-[18px] text-[#30343b] whitespace-nowrap">{"Codex CLI"}</Text>
<Ellipse designId="ui-0055" name="发送按钮" className="absolute absolute left-[84px] top-[0px] w-[34px] h-[34px] bg-[#ededed]" />
<Vector designId="ui-0056" name="发送图标" className="absolute absolute left-[90px] top-[6px] w-[22px] h-[22px] fill-none stroke-[#969696] [stroke-width:1.7] [stroke-linecap:round] [stroke-linejoin:round]" viewBox="0 0 24 24" path={{"anchors":[{"id":"a-0","x":12,"y":19},{"id":"a-1","x":12,"y":5}],"closed":false,"contours":[{"anchors":[{"id":"a-2","x":6,"y":11},{"id":"a-3","x":12,"y":5},{"id":"a-4","x":18,"y":11}],"closed":false}]}} />
</Frame>
</Frame>
<Frame designId="suggest" name="需求建议" className="absolute left-[395px] top-[312px] w-[334px] h-[34px]">
<Frame designId="ui-0063" name="产品官网建议" className="absolute left-[0px] top-[0px] w-[103px] h-[34px] bg-[#ffffff] border border-[#e5e7eb] rounded-full">
<Vector designId="ui-0060" name="模板图标" className="absolute left-[13px] top-[9px] w-[16px] h-[16px] fill-none stroke-[#356af0] [stroke-width:1.7] [stroke-linecap:round] [stroke-linejoin:round]" viewBox="0 0 24 24" path={{"anchors":[{"id":"a-0","x":3,"y":4},{"id":"a-1","x":21,"y":4},{"id":"a-2","x":21,"y":9},{"id":"a-3","x":3,"y":9}],"closed":true,"contours":[{"anchors":[{"id":"a-4","x":3,"y":13},{"id":"a-5","x":10,"y":13},{"id":"a-6","x":10,"y":21},{"id":"a-7","x":3,"y":21}],"closed":true},{"anchors":[{"id":"a-8","x":14,"y":13},{"id":"a-9","x":21,"y":13},{"id":"a-10","x":21,"y":21},{"id":"a-11","x":14,"y":21}],"closed":true}]}} />
<Text designId="ui-0061" name="建议内容" className="absolute left-[36px] top-[8px] w-[65px] h-[18px] text-[12px] leading-[18px] text-[#30343b] whitespace-nowrap">{"产品官网"}</Text>
</Frame>
<Frame designId="ui-0067" name="数据看板建议" className="absolute left-[113px] top-[0px] w-[103px] h-[34px] bg-[#ffffff] border border-[#e5e7eb] rounded-full">
<Vector designId="ui-0064" name="数据看板图标" className="absolute left-[13px] top-[9px] w-[16px] h-[16px] fill-none stroke-[#356af0] [stroke-width:1.7] [stroke-linecap:round] [stroke-linejoin:round]" viewBox="0 0 24 24" path={{"anchors":[{"id":"a-0","x":4,"y":20},{"id":"a-1","x":4,"y":9}],"closed":false,"contours":[{"anchors":[{"id":"a-2","x":12,"y":20},{"id":"a-3","x":12,"y":3}],"closed":false},{"anchors":[{"id":"a-4","x":20,"y":20},{"id":"a-5","x":20,"y":14}],"closed":false}]}} />
<Text designId="ui-0065" name="建议内容" className="absolute left-[36px] top-[8px] w-[65px] h-[18px] text-[12px] leading-[18px] text-[#30343b] whitespace-nowrap">{"数据看板"}</Text>
</Frame>
<Frame designId="ui-0071" name="移动端应用建议" className="absolute left-[226px] top-[0px] w-[108px] h-[34px] bg-[#ffffff] border border-[#e5e7eb] rounded-full">
<Vector designId="ui-0068" name="手机图标" className="absolute left-[13px] top-[9px] w-[16px] h-[16px] fill-none stroke-[#6449ea] [stroke-width:1.7] [stroke-linecap:round] [stroke-linejoin:round]" viewBox="0 0 24 24" path={{"anchors":[{"id":"a-0","x":6,"y":2},{"id":"a-1","x":18,"y":2},{"id":"a-2","x":18,"y":22},{"id":"a-3","x":6,"y":22}],"closed":true,"contours":[{"anchors":[{"id":"a-4","x":11,"y":18},{"id":"a-5","x":13,"y":18}],"closed":false}]}} />
<Text designId="ui-0069" name="建议内容" className="absolute left-[36px] top-[8px] w-[70px] h-[18px] text-[12px] leading-[18px] text-[#30343b] whitespace-nowrap">{"移动端应用"}</Text>
</Frame>
</Frame>
</Frame>
<Frame designId="ui-0116" name="最近项目区域" className="absolute left-[271px] top-[519px] w-[1122px] h-[320px]">
<Text designId="ui-0073" name="最近项目标题" className="absolute left-[0px] top-[2px] w-[88px] h-[27px] text-[18px] leading-[27px] text-[#191b20] whitespace-nowrap font-semibold">{"最近项目"}</Text>
<Text designId="ui-0075" name="全部项目链接" className="absolute left-[92px] top-[7px] w-[54px] h-[18px] text-[12px] leading-[18px] text-[#656d79] whitespace-nowrap">{"全部项目"}</Text>
<Vector designId="ui-0076" name="前往图标" className="absolute left-[145px] top-[9px] w-[14px] h-[14px] fill-none stroke-[#656d79] [stroke-width:1.7] [stroke-linecap:round] [stroke-linejoin:round]" viewBox="0 0 24 24" path={{"anchors":[{"id":"a-0","x":9,"y":5},{"id":"a-1","x":16,"y":12},{"id":"a-2","x":9,"y":19}],"closed":false}} />
<Frame designId="view" name="显示方式" className="absolute left-[1054px] top-[0px] w-[68px] h-[32px] bg-[#f1f3f6] rounded-[10px]">
<Rect designId="studio-19" name="网格选中" className="absolute left-[3px] top-[3px] w-[30px] h-[26px] bg-[#ffffff] rounded-[7px] shadow-sm" />
<Vector designId="studio-20" name="网格图标" className="absolute left-[10px] top-[8px] w-[16px] h-[16px] fill-none stroke-[#356af0] [stroke-width:1.7] [stroke-linecap:round] [stroke-linejoin:round]" viewBox="0 0 24 24" path={{"anchors":[{"id":"a-0","x":3,"y":3},{"id":"a-1","x":10,"y":3},{"id":"a-2","x":10,"y":10},{"id":"a-3","x":3,"y":10}],"closed":true,"contours":[{"anchors":[{"id":"a-4","x":14,"y":3},{"id":"a-5","x":21,"y":3},{"id":"a-6","x":21,"y":10},{"id":"a-7","x":14,"y":10}],"closed":true},{"anchors":[{"id":"a-8","x":3,"y":14},{"id":"a-9","x":10,"y":14},{"id":"a-10","x":10,"y":21},{"id":"a-11","x":3,"y":21}],"closed":true},{"anchors":[{"id":"a-12","x":14,"y":14},{"id":"a-13","x":21,"y":14},{"id":"a-14","x":21,"y":21},{"id":"a-15","x":14,"y":21}],"closed":true}]}} />
<Vector designId="studio-21" name="列表图标" className="absolute left-[42px] top-[8px] w-[16px] h-[16px] fill-none stroke-[#656d79] [stroke-width:1.7] [stroke-linecap:round] [stroke-linejoin:round]" viewBox="0 0 24 24" path={{"anchors":[{"id":"a-0","x":4,"y":6},{"id":"a-1","x":5,"y":6}],"closed":false,"contours":[{"anchors":[{"id":"a-2","x":9,"y":6},{"id":"a-3","x":21,"y":6}],"closed":false},{"anchors":[{"id":"a-4","x":4,"y":12},{"id":"a-5","x":5,"y":12}],"closed":false},{"anchors":[{"id":"a-6","x":9,"y":12},{"id":"a-7","x":21,"y":12}],"closed":false},{"anchors":[{"id":"a-8","x":4,"y":18},{"id":"a-9","x":5,"y":18}],"closed":false},{"anchors":[{"id":"a-10","x":9,"y":18},{"id":"a-11","x":21,"y":18}],"closed":false}]}} />
</Frame>
<Frame designId="ui-0091" name="最近项目 · Orbit FM · 音乐电台" className="absolute left-[0px] top-[48px] w-[360px] h-[265px]">
<Frame designId="ui-0088" name="文档预览" className="absolute left-[0px] top-[0px] w-[360px] h-[209px]">
<Rect designId="ui-0077" name="预览背景" className="absolute left-[0px] top-[0px] w-[360px] h-[209px] bg-[#f1f3f6] rounded-[14px]" />
<Frame designId="ui-0086" name="项目首页" className="absolute left-[0px] top-[0px] w-[360px] h-[209px]">
<Frame designId="ui-0078" name="网站画板" className="absolute left-[42px] top-[20px] w-[276px] h-[168px] bg-[#1b1c29] rounded-[5px]">
<Text designId="ui-0079" name="封面品牌" className="absolute left-[15px] top-[14px] w-[84px] h-[15px] text-[10px] leading-[15px] text-[#7fa4ff] whitespace-nowrap font-bold">{"Orbit FM"}</Text>
<Text designId="ui-0080" name="封面导航" className="absolute left-[182px] top-[17px] w-[84px] h-[11px] text-[7px] leading-[11px] text-[#ffffff] whitespace-nowrap">{"发现    电台    收藏"}</Text>
<Text designId="ui-0081" name="封面标题" className="absolute left-[15px] top-[60px] w-[190px] h-[30px] text-[20px] leading-[30px] text-[#ffffff] whitespace-nowrap font-bold tracking-[-0.5px]">{"Sound Waves"}</Text>
<Text designId="ui-0082" name="封面副文" className="absolute left-[15px] top-[90px] w-[136px] h-[12px] text-[8px] leading-[12px] text-[#c6cbdb] whitespace-nowrap">{"一段属于你的声音旅程"}</Text>
<Frame designId="ui-0083" name="封面按钮" className="absolute left-[15px] top-[123px] w-[58px] h-[18px] bg-[#356af0] rounded-full">
<Text designId="ui-0084" name="封面行动" className="absolute left-[0px] top-[3px] w-[58px] h-[12px] text-[8px] leading-[12px] text-[#ffffff] whitespace-nowrap text-center">{"开始收听"}</Text>
</Frame>
<Frame designId="studio-27" name="唱片纹理层 1" className="absolute left-[159px] top-[39px] w-[102px] h-[102px]">
<Ellipse designId="ui-0085" name="唱片纹理 1" className="absolute absolute left-[0px] top-[0px] w-[102px] h-[102px] border-[3px] border-[#a696ff]" />
<Ellipse designId="studio-22" name="唱片纹理 2" className="absolute absolute left-[3px] top-[3px] w-[96px] h-[96px] border-[3px] border-[#6243cb]" />
<Ellipse designId="studio-23" name="唱片纹理 3" className="absolute absolute left-[6px] top-[6px] w-[90px] h-[90px] border-[3px] border-[#a696ff]" />
<Ellipse designId="studio-24" name="唱片纹理 4" className="absolute absolute left-[9px] top-[9px] w-[84px] h-[84px] border-[3px] border-[#6243cb]" />
<Ellipse designId="studio-25" name="唱片纹理 5" className="absolute absolute left-[12px] top-[12px] w-[78px] h-[78px] border-[3px] border-[#a696ff]" />
<Ellipse designId="studio-26" name="唱片纹理 6" className="absolute absolute left-[15px] top-[15px] w-[72px] h-[72px] border-[3px] border-[#6243cb]" />
</Frame>
<Frame designId="studio-34" name="唱片纹理层 2" className="absolute left-[177px] top-[57px] w-[66px] h-[66px]">
<Ellipse designId="studio-28" name="唱片纹理 7" className="absolute absolute left-[0px] top-[0px] w-[66px] h-[66px] border-[3px] border-[#a696ff]" />
<Ellipse designId="studio-29" name="唱片纹理 8" className="absolute absolute left-[3px] top-[3px] w-[60px] h-[60px] border-[3px] border-[#6243cb]" />
<Ellipse designId="studio-30" name="唱片纹理 9" className="absolute absolute left-[6px] top-[6px] w-[54px] h-[54px] border-[3px] border-[#a696ff]" />
<Ellipse designId="studio-31" name="唱片纹理 10" className="absolute absolute left-[9px] top-[9px] w-[48px] h-[48px] border-[3px] border-[#6243cb]" />
<Ellipse designId="studio-32" name="唱片纹理 11" className="absolute absolute left-[12px] top-[12px] w-[42px] h-[42px] border-[3px] border-[#a696ff]" />
<Ellipse designId="studio-33" name="唱片纹理 12" className="absolute absolute left-[15px] top-[15px] w-[36px] h-[36px] border-[3px] border-[#6243cb]" />
</Frame>
<Ellipse designId="studio-35" name="唱片中心" className="absolute left-[198px] top-[78px] w-[24px] h-[24px] bg-[#7fa4ff]" />
<Ellipse designId="studio-36" name="唱片孔" className="absolute left-[206px] top-[86px] w-[8px] h-[8px] bg-[#191b20]" />
</Frame>
</Frame>
</Frame>
<Vector designId="studio-37" name="文件图标" className="absolute left-[2px] top-[225px] w-[16px] h-[16px] fill-none stroke-[#356af0] [stroke-width:1.7] [stroke-linecap:round] [stroke-linejoin:round]" viewBox="0 0 24 24" path={{"anchors":[{"id":"a-0","x":6,"y":3},{"id":"a-1","x":14,"y":3},{"id":"a-2","x":19,"y":8},{"id":"a-3","x":19,"y":21},{"id":"a-4","x":6,"y":21}],"closed":true,"contours":[{"anchors":[{"id":"a-5","x":14,"y":3},{"id":"a-6","x":14,"y":8},{"id":"a-7","x":19,"y":8}],"closed":false},{"anchors":[{"id":"a-8","x":9,"y":12},{"id":"a-9","x":16,"y":12}],"closed":false},{"anchors":[{"id":"a-10","x":9,"y":16},{"id":"a-11","x":16,"y":16}],"closed":false}]}} />
<Text designId="ui-0089" name="项目名称" className="absolute left-[26px] top-[222px] w-[300px] h-[21px] text-[14px] leading-[21px] text-[#191b20] whitespace-nowrap font-semibold">{"Orbit FM · 音乐电台"}</Text>
<Text designId="ui-0090" name="项目更新时间" className="absolute left-[26px] top-[246px] w-[200px] h-[18px] text-[12px] leading-[18px] text-[#656d79] whitespace-nowrap">{"刚刚更新"}</Text>
</Frame>
<Frame designId="ui-0110" name="最近项目 · 运营数据看板" className="absolute left-[381px] top-[48px] w-[360px] h-[265px]">
<Frame designId="ui-0107" name="文档预览" className="absolute left-[0px] top-[0px] w-[360px] h-[209px]">
<Rect designId="ui-0092" name="预览背景" className="absolute left-[0px] top-[0px] w-[360px] h-[209px] bg-[#f1f3f6] rounded-[14px]" />
<Frame designId="ui-0105" name="项目首页" className="absolute left-[0px] top-[0px] w-[360px] h-[209px]">
<Rect designId="ui-0093" name="看板画板" className="absolute left-[42px] top-[20px] w-[276px] h-[168px] bg-[#ffffff] rounded-[5px]" />
<Frame designId="ui-0094" name="导航" className="absolute left-[42px] top-[20px] w-[48px] h-[168px] bg-[#222631] rounded-l-[5px]">
<Rect designId="ui-0095" name="标志" className="absolute left-[10px] top-[15px] w-[15px] h-[14px] bg-[#7fa4ff] rounded" />
<Text designId="studio-38" name="看板导航 · 概览" className="absolute left-[11px] top-[47px] w-[35px] h-[12px] text-[8px] leading-[12px] text-[#ffffff] whitespace-nowrap">{"概览"}</Text>
<Text designId="studio-39" name="看板导航 · 项目" className="absolute left-[11px] top-[68px] w-[35px] h-[12px] text-[8px] leading-[12px] text-[#ffffff] whitespace-nowrap">{"项目"}</Text>
<Text designId="studio-40" name="看板导航 · 分析" className="absolute left-[11px] top-[89px] w-[35px] h-[12px] text-[8px] leading-[12px] text-[#ffffff] whitespace-nowrap">{"分析"}</Text>
<Text designId="studio-41" name="看板导航 · 设置" className="absolute left-[11px] top-[110px] w-[35px] h-[12px] text-[8px] leading-[12px] text-[#ffffff] whitespace-nowrap">{"设置"}</Text>
</Frame>
<Text designId="ui-0096" name="看板标题" className="absolute left-[104px] top-[32px] w-[110px] h-[17px] text-[11px] leading-[17px] text-[#191b20] whitespace-nowrap font-semibold">{"数据概览"}</Text>
<Rect designId="ui-0097" name="访问统计" className="absolute left-[104px] top-[55px] w-[91px] h-[41px] bg-[#eff2fe] rounded-[4px]" />
<Rect designId="ui-0098" name="项目统计" className="absolute left-[204px] top-[55px] w-[96px] h-[41px] bg-[#e8f2ff] rounded-[4px]" />
<Text designId="studio-42" name="访问次数" className="absolute left-[111px] top-[59px] w-[60px] h-[12px] text-[8px] leading-[12px] text-[#656d79] whitespace-nowrap">{"总访问量"}</Text>
<Text designId="ui-0099" name="统计数" className="absolute left-[111px] top-[71px] w-[80px] h-[20px] text-[13px] leading-[20px] text-[#30343b] whitespace-nowrap font-semibold">{"12,480"}</Text>
<Text designId="studio-43" name="收藏数" className="absolute left-[211px] top-[59px] w-[65px] h-[12px] text-[8px] leading-[12px] text-[#656d79] whitespace-nowrap">{"总收藏量"}</Text>
<Text designId="studio-44" name="收藏总计" className="absolute left-[211px] top-[71px] w-[75px] h-[20px] text-[13px] leading-[20px] text-[#30343b] whitespace-nowrap font-semibold">{"3,206"}</Text>
<Frame designId="studio-45" name="季度数据 1" className="absolute left-[105px] top-[127px] w-[42px] h-[44px]">
<Rect designId="ui-0100" name="第 1 月" className="absolute absolute left-[0px] top-[22px] w-[10px] h-[22px] bg-[#99abf7] rounded-t-[2px]" />
<Rect designId="ui-0101" name="第 2 月" className="absolute absolute left-[16px] top-[0px] w-[10px] h-[44px] bg-[#99abf7] rounded-t-[2px]" />
<Rect designId="ui-0102" name="第 3 月" className="absolute absolute left-[32px] top-[9px] w-[10px] h-[35px] bg-[#99abf7] rounded-t-[2px]" />
</Frame>
<Frame designId="studio-47" name="季度数据 2" className="absolute left-[153px] top-[110px] w-[42px] h-[61px]">
<Rect designId="ui-0103" name="第 4 月" className="absolute absolute left-[0px] top-[0px] w-[10px] h-[61px] bg-[#6449ea] rounded-t-[2px]" />
<Rect designId="ui-0104" name="第 5 月" className="absolute absolute left-[16px] top-[35px] w-[10px] h-[26px] bg-[#99abf7] rounded-t-[2px]" />
<Rect designId="studio-46" name="第 6 月" className="absolute absolute left-[32px] top-[22px] w-[10px] h-[39px] bg-[#99abf7] rounded-t-[2px]" />
</Frame>
<Frame designId="studio-51" name="季度数据 3" className="absolute left-[201px] top-[116px] w-[42px] h-[55px]">
<Rect designId="studio-48" name="第 7 月" className="absolute absolute left-[0px] top-[0px] w-[10px] h-[55px] bg-[#99abf7] rounded-t-[2px]" />
<Rect designId="studio-49" name="第 8 月" className="absolute absolute left-[16px] top-[22px] w-[10px] h-[33px] bg-[#99abf7] rounded-t-[2px]" />
<Rect designId="studio-50" name="第 9 月" className="absolute absolute left-[32px] top-[6px] w-[10px] h-[49px] bg-[#99abf7] rounded-t-[2px]" />
</Frame>
<Frame designId="studio-55" name="季度数据 4" className="absolute left-[249px] top-[115px] w-[42px] h-[56px]">
<Rect designId="studio-52" name="第 10 月" className="absolute absolute left-[0px] top-[29px] w-[10px] h-[27px] bg-[#99abf7] rounded-t-[2px]" />
<Rect designId="studio-53" name="第 11 月" className="absolute absolute left-[16px] top-[0px] w-[10px] h-[56px] bg-[#99abf7] rounded-t-[2px]" />
<Rect designId="studio-54" name="第 12 月" className="absolute absolute left-[32px] top-[16px] w-[10px] h-[40px] bg-[#99abf7] rounded-t-[2px]" />
</Frame>
</Frame>
</Frame>
<Vector designId="studio-56" name="文件图标" className="absolute left-[2px] top-[225px] w-[16px] h-[16px] fill-none stroke-[#356af0] [stroke-width:1.7] [stroke-linecap:round] [stroke-linejoin:round]" viewBox="0 0 24 24" path={{"anchors":[{"id":"a-0","x":6,"y":3},{"id":"a-1","x":14,"y":3},{"id":"a-2","x":19,"y":8},{"id":"a-3","x":19,"y":21},{"id":"a-4","x":6,"y":21}],"closed":true,"contours":[{"anchors":[{"id":"a-5","x":14,"y":3},{"id":"a-6","x":14,"y":8},{"id":"a-7","x":19,"y":8}],"closed":false},{"anchors":[{"id":"a-8","x":9,"y":12},{"id":"a-9","x":16,"y":12}],"closed":false},{"anchors":[{"id":"a-10","x":9,"y":16},{"id":"a-11","x":16,"y":16}],"closed":false}]}} />
<Text designId="ui-0108" name="项目名称" className="absolute left-[26px] top-[222px] w-[300px] h-[21px] text-[14px] leading-[21px] text-[#191b20] whitespace-nowrap font-semibold">{"运营数据看板"}</Text>
<Text designId="ui-0109" name="项目更新时间" className="absolute left-[26px] top-[246px] w-[200px] h-[18px] text-[12px] leading-[18px] text-[#656d79] whitespace-nowrap">{"昨天更新"}</Text>
</Frame>
<Frame designId="ui-0115" name="新建项目入口" className="absolute left-[762px] top-[48px] w-[360px] h-[209px] bg-[#fafbfc] border border-dashed border-[#c8cbd2] rounded-[14px]">
<Ellipse designId="ui-0111" name="新建图标底" className="absolute left-[161px] top-[69px] w-[38px] h-[38px] bg-[#ffffff] border border-[#e5e7eb]" />
<Vector designId="ui-0112" name="添加图标" className="absolute left-[169px] top-[77px] w-[22px] h-[22px] fill-none stroke-[#656d79] [stroke-width:1.7] [stroke-linecap:round] [stroke-linejoin:round]" viewBox="0 0 24 24" path={{"anchors":[{"id":"a-0","x":12,"y":5},{"id":"a-1","x":12,"y":19}],"closed":false,"contours":[{"anchors":[{"id":"a-2","x":5,"y":12},{"id":"a-3","x":19,"y":12}],"closed":false}]}} />
<Text designId="ui-0113" name="新建项目" className="absolute left-[80px] top-[119px] w-[200px] h-[18px] text-[12px] leading-[18px] text-[#656d79] whitespace-nowrap text-center">{"新建空白项目"}</Text>
</Frame>
</Frame>
</Frame>
</Page>
);
