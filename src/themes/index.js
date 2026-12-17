// 外观登记处。新增一套外观：在这里加一项，写好配色变量即可；
// 想要不同的布局，再提供 Home / Study / Cover / Backdrop 组件。
import { ClassicHome, ClassicBackdrop } from './classic/Home.jsx';
import ClassicStudy from './classic/Study.jsx';
import * as Plates from './plates/index.jsx';
import * as Wild from './wild/index.jsx';
import * as Blank from './blank/index.jsx';
import * as Tide from './tide/index.jsx';

const classic = { Home: ClassicHome, Study: ClassicStudy, Backdrop: ClassicBackdrop };
/**
 * id        保存在设置里的稳定编号，不要改
 * variant   A–D：四套主打外观共用一套结构，按 variant 区分首页主视觉
 * night     有夜间版本
 * color     浏览器地址栏颜色 [日间, 夜间]
 */
export const THEMES = [
  { id: 'british', name: '英伦书页', variant: 'A', main: true, color: ['#faf8f1'], ...classic },
  { id: 'lakeside', name: '山湖暮色', variant: 'B', main: true, color: ['#162638'], ...classic },
  { id: 'minimal', name: '极简词典', variant: 'C', main: true, color: ['#ffffff'], ...classic },
  { id: 'whale', name: '深海鲸游', variant: 'D', main: true, color: ['#06152e'], ...classic },
  { id: 'plates', name: '画页', night: true, color: ['#fbf4e6', '#1b2032'], ...Plates },
  { id: 'wild', name: '山野', night: true, color: ['#0d2c40', '#0a1a24'], ...Wild },
  { id: 'blank', name: '留白', night: true, color: ['#ffffff', '#000000'], ...Blank },
  { id: 'tide', name: '潮汐', night: true, color: ['#f6c9ae', '#141a3c'], ...Tide },
];
export const themeById = (id) => THEMES.find((t) => t.id === id) ?? THEMES[0];
