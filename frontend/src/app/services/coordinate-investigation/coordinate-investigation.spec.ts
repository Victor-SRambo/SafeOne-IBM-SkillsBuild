import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createService } from '../../../../test/service-test-utils';
import { CoordinateInvestigationService } from './coordinate-investigation';
import { RequestConsoleApiService } from '../request-console-api/request-console-api';
import { ManageConsoleStateService } from '../manage-console-state/manage-console-state';
import { ManageGraphService } from '../manage-graph/manage-graph';
import { ManageLedgerService } from '../manage-ledger/manage-ledger';
import { ReviewDecisionService } from '../review-decision/review-decision';
import { ManageDecisionWorkflowService } from '../manage-decision-workflow/manage-decision-workflow';
import { ManageCaseAiWorkflowsService } from '../manage-case-ai-workflows/manage-case-ai-workflows';
import { FindAccountsService } from '../find-accounts/find-accounts';
import { BuildAccountIdentityService } from '../build-account-identity/build-account-identity';
import { BuildFinancialSummaryService } from '../build-financial-summary/build-financial-summary';
import { AnalyzeRiskService } from '../analyze-risk/analyze-risk';
import { BuildMedSummaryService } from '../build-med-summary/build-med-summary';

test('inicializa a investigação uma única vez', () => {
  let calls = 0;
  const api = {
    request: () => {
      calls++;
      return new Promise(() => {});
    },
  };
  const graph = {
    onInspectorTabChanged() {},
    onInspectorToggle() {},
    onQueueOpen() {},
    onGroupChanged() {},
    connectInvestigation() {},
    createGraphRenderer: () => ({ renderGraph() {}, fitGraphNodes() {} }),
  };
  const ledger = { connectGraph() {} };
  const review = { connectDecisionReview() {} };
  const panel = {
    onHover() {},
    onRefreshAccount() {},
    onDraftChange() {},
    onSelectionChange() {},
    onSubtabChange() {},
    onReportGenerated() {},
    onSuggest() {},
  };
  const consoleView = { onRiskAction() {}, onThemeChange() {} };
  const ai = {
    createWorkflows: () => ({ riskHypotheses: new Map(), decisionAnalyses: new Map() }),
  };
  const { instance, destroy } = createService(CoordinateInvestigationService, [
    { provide: RequestConsoleApiService, useValue: api },
    { provide: FindAccountsService, useValue: { loadOverview: () => api.request() } },
    { provide: ManageGraphService, useValue: graph },
    { provide: ManageLedgerService, useValue: ledger },
    { provide: ReviewDecisionService, useValue: review },
    { provide: ManageDecisionWorkflowService, useValue: panel },
    { provide: ManageConsoleStateService, useValue: consoleView },
    { provide: ManageCaseAiWorkflowsService, useValue: ai },
    BuildAccountIdentityService,
    BuildFinancialSummaryService,
    AnalyzeRiskService,
    BuildMedSummaryService,
  ]);
  instance.startInvestigation();
  instance.startInvestigation();
  assert.equal(calls, 1);
  destroy();
});
