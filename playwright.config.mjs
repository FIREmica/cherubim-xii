import { defineConfig } from '@playwright/test';
process.env.CHX_CONSOLE_DIRECTORY ??= 'var/console-ui-'+Date.now();
process.env.CHX_CONSOLE_PORT='3187';
export default defineConfig({testDir:'tests/ui',testMatch:'*.spec.mjs',workers:1,retries:0,timeout:30000,outputDir:'output/playwright/artifacts',reporter:[['list'],['json',{outputFile:'output/playwright/results.json'}]],use:{baseURL:'http://127.0.0.1:3187',channel:'chrome',headless:true,viewport:{width:1440,height:1000},trace:'retain-on-failure'},webServer:{command:'node dist/src/console/cli.js',url:'http://127.0.0.1:3187/api/status',reuseExistingServer:false,timeout:15000,env:{CHX_CONSOLE_DIRECTORY:process.env.CHX_CONSOLE_DIRECTORY,CHX_CONSOLE_PORT:'3187'}}});
