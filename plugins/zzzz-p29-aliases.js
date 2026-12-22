// Doosre naam wali commands: existing command ko naya alias.
// "zzzz" name: ported-commands loader ke baad load hona zaroori hai.
const { commands } = require('../arslan');

const ALIASES = {
    imagine: 'dall',
    translate: 'trt',
    simage: 'photo',
    video: 'ytv',
    setgpp: 'gpp',
    groupjids: 'gjid',
    antibadword: 'antiword',
    antiviewonce: 'antivv',
    delete: 'dlt',
    chreact: 'creact',
    emojimix: 'emix',
    listsudo: 'getsudo',
    update: 'updatenow'
};

for (const [name, alias] of Object.entries(ALIASES)) {
    const found = commands.find(c => c.on !== 'body' && c.pattern === name);
    if (found) found.alias = [...(found.alias || []), alias];
    else console.error(`[p29-aliases] command not found: ${name}`);
}
