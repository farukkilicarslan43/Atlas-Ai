ATLAS JavaScript SDK

Node.js 20+; keep API keys on a trusted backend, never in browser JavaScript.


const { Atlas } = require("./atlas");
const atlas = new Atlas({
  apiKey: process.env.ATLAS_API_KEY,
  baseURL: process.env.ATLAS_BASE_URL
});
const result = await atlas.chat([{ role: "user", content: "Hello" }]);
console.log(result.choices[0].message.content);

For streaming, iterate for await (const token of atlas.stream(messages)).

