// Only the INSERT webhook on qa_sos_alerts should call this function.
import { notify } from "./notify.mjs";

Deno.serve((request: Request) => notify(request, Deno.env.get, fetch));
