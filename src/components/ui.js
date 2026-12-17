import { createContext, useContext } from 'react';

/** 外观、收藏、导航、提示：所有页面都会用到的少量共享状态 */
export const UIContext = createContext(null);
export const useUI = () => useContext(UIContext);
