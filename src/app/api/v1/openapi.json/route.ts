import {openapi} from '@/lib/contract'
export function GET(){return Response.json(openapi())}