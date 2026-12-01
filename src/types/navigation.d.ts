declare global {
  namespace ReactNavigation {
    interface RootParamList {
      // 允许任意页面名，且参数可以是任意对象或不传
      [key: string]: Record<string, any> | undefined;
    }
  }
}

export {};
