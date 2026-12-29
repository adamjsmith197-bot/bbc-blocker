const platforms={
 netflix:{name:'Netflix'},
 prime:{name:'Prime Video',hosts:['www.primevideo.com','www.amazon.co.uk','watch.amazon.co.uk'],home:'https://www.primevideo.com/',help:'https://www.primevideo.com/help?nodeId=G26NRYUT8ATMMZRB',note:'Prime Video supports viewing restrictions with a PIN. Fire TV has separate controls. The browser filter uses video pages only, including the UK Amazon video paths.'},
 disney:{name:'Disney+',hosts:['www.disneyplus.com'],home:'https://www.disneyplus.com/',help:'https://help.disneyplus.com/en-GB/article/disneyplus-parental-controls',note:'Disney+ offers profile content ratings, Junior Mode and profile PINs. The extension filters listed series in the browser.'},
 paramount:{name:'Paramount+',hosts:['www.paramountplus.com','www.intl.paramountplus.com'],home:'https://www.paramountplus.com/gb/'},
 now:{name:'NOW',hosts:['www.nowtv.com'],home:'https://www.nowtv.com/'},
 acorn:{name:'Acorn TV',hosts:['acorn.tv','www.acorn.tv'],home:'https://acorn.tv/'},
 u:{name:'U',hosts:['u.co.uk','www.u.co.uk'],home:'https://u.co.uk/',note:'The separate BBC extended filter redirects all of U. Switch that off to filter individual U titles instead. Check your DNS rules too.'},
 sky:{name:'Sky Go',home:'https://www.sky.com/watch/sky-go',note:'Sky Go uses its own app. Use this list for reference. The extension cannot hide or stop titles in the app.'}
};
const patterns=key=>platforms[key].hosts.flatMap(host=>(host==='www.amazon.co.uk'?['/gp/video/*','/Amazon-Video/*','/primevideo/*']:['/*']).map(path=>'https://'+host+path));
const origins=key=>platforms[key].hosts.map(host=>'https://'+host+'/*');
