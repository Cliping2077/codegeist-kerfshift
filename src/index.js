import api, {route} from '@forge/api';
import ResolverModule from '@forge/resolver';
import {bounded} from './budget.mjs';

async function getIssue(key) {
  const r=await api.asUser().requestJira(
    route`/rest/api/3/issue/${key}?fields=description,project,status,updated`,
    {headers:{Accept:'application/json'}}
  );
  if (!r.ok) throw new Error('UNAVAILABLE');
  return r.json();
}
export async function planRails(payload,context) {
  if(payload?.mode==='jira' && !(context?.accountId || context?.principal?.accountId))
    return {ok:false,code:'UNAVAILABLE'};
  return bounded(payload,getIssue);
}
const Resolver=typeof ResolverModule==='function'?ResolverModule:ResolverModule.default;
const resolver=new Resolver();
resolver.define('planRails',({payload,context})=>planRails(payload,context));
export const handler=resolver.getDefinitions();
