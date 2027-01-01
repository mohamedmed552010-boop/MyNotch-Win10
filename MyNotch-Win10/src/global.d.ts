export {};
declare global {
  interface Window {
    mynotch: {
      getSettings(): Promise<any>; setSettings(s: any): Promise<boolean>; setExpanded(expanded:boolean,width:number):Promise<boolean>;
      readClipboard(): Promise<{type:string;value:string;at:number}|null>;
      writeClipboard(v:string): Promise<boolean>;
      pickWallpaper(): Promise<string|null>; setWallpaper(p:string): Promise<boolean>;
      openFile(p:string): Promise<void>; getRecentFiles(): Promise<string[]>;
      addRecentFile(p:string): Promise<string[]>; captureScreen(): Promise<string>;
      getMetrics(): Promise<{memory:number;cpu:number}>; onOpenSettings(cb:()=>void):void;
    }
  }
}
