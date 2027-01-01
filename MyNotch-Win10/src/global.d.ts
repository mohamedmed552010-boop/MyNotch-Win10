export {};
declare global {
  interface Window {
    mynotch: {
      getSettings(): Promise<any>;
      setSettings(s: any): Promise<any>;
      setInteractive(v: boolean): Promise<boolean>;
      show(): Promise<boolean>;
      readClipboard(): Promise<string>;
      writeClipboard(v: string): Promise<boolean>;
      pickFolder(): Promise<string|null>;
      pickAudio(): Promise<{path:string;url:string;name:string}|null>;
      listFiles(p: string): Promise<Array<{name:string;path:string;isDirectory:boolean;size:number;modified:number;url:string}>>;
      moveFile(source:string,folder:string):Promise<string>;
      openFile(p:string):Promise<boolean>;
      getRecentFiles():Promise<string[]>;
      getFolders():Promise<Array<{name:string;path:string}>>;
      openApp(id:string):Promise<boolean>;
      spotifyRequest(token:string,method:string,endpoint:string,body?:unknown):Promise<any>;
      on(channel:string,callback:()=>void):void;
    }
  }
}
