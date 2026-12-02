// src/services/codes/index.ts
import { getFirebaseAuth } from '../firebase';
import { createCodesService, createRestCodesStore } from './token-service';

const firestoreCodesStore = createRestCodesStore({
  auth: getFirebaseAuth(),
  codesCollection: 'codes',
});

export const codesService = createCodesService(firestoreCodesStore);

export {
  buildSessionJwt,
  createCodesService,
  createRestCodesStore,
  issueSessionCodes,
  parseAndVerifySessionJwt,
  type CodesStore,
  type IssueTicketsInput,
  type SessionJwtClaims,
} from './token-service';
