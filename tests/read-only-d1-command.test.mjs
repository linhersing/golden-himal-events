import test from 'node:test';
import assert from 'node:assert/strict';
import {readOnlyD1Command} from '../scripts/read-only-d1-command.mjs';
const sql=s=>['d1','execute','E2E_DB','--remote','--command',s,'--json'];
test('only designated restore info and single SELECT queries may run in static release mode',()=>{
 assert(readOnlyD1Command(['d1','time-travel','info','E2E_DB','--json']));
 assert(readOnlyD1Command(sql('SELECT COUNT(*) AS n FROM e2e_applications')));
 assert(readOnlyD1Command(sql("SELECT COUNT(*) AS n FROM pragma_table_info('e2e_applications')")));
 for(const value of [sql('DELETE FROM e2e_applications'),sql('SELECT 1; DROP TABLE e2e_accounts'),sql('SELECT 1 -- ignored'),sql('SELECT /* comment */ 1'),
 ['d1','time-travel','restore','E2E_DB','--json'],['d1','delete','E2E_DB','--yes'],['d1','execute','E2E_DB','--remote','--file','migration.sql','--json'],
 ['d1','execute','DB','--remote','--command','SELECT 1','--json']])assert.equal(readOnlyD1Command(value),false,JSON.stringify(value));
});
