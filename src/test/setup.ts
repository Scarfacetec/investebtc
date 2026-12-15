import "@testing-library/jest-dom/vitest";

// Node 26 exposes a localStorage getter without a backing file. Some Vitest
// versions retain that getter instead of jsdom's storage; supply the Web API.
for (const name of ["localStorage", "sessionStorage"] as const) {
  if (window[name]) continue;
  const values = new Map<string,string>();
  Object.defineProperty(window,name,{configurable:true,value:{
    get length(){return values.size;},
    clear(){values.clear();},
    getItem(key:string){return values.get(String(key))??null;},
    key(index:number){return [...values.keys()][index]??null;},
    removeItem(key:string){values.delete(String(key));},
    setItem(key:string,value:string){values.set(String(key),String(value));},
  }});
}

Object.defineProperty(window, "scrollTo", {
  writable: true,
  value: () => {},
});

Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => {},
  }),
});
