import type {PlatformRequest,PlatformResponse} from '../../src/platform/http.js';
import {cookie} from '../../src/platform/http.js';
import {readSession as verify,SESSION_COOKIE_NAME} from '../../src/platform/auth.js';
export default function handler(req:PlatformRequest,res:PlatformResponse){const claims=verify(cookie(req,SESSION_COOKIE_NAME));if(!claims){res.status(401).json({authenticated:false});return;}res.status(200).json({authenticated:true,role:claims.role,csrf:claims.csrf,expiresAt:claims.exp});}
