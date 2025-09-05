/**
 * @fileoverview This file is the entry point for the Genkit development server.
 *
 * To run the server, use the command: `npm run genkit:dev`
 */

// We must import the flows here to register them with the Genkit server.
import './flows/ai-study-assistant';
import './flows/code-simulation-flow';
import './flows/learning-plan-flow';

// PM子代理系统相关流程
import './flows/project-management-flow';
import './flows/project-workflow-engine';
import './flows/prd-generator';
import './flows/task-management-integration';
import './flows/quality-control-framework';
import './flows/pm-agent-system';

// We don't need to export anything from this file.
export {};
