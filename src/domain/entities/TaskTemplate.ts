import type { Priority } from './Task';

export interface TaskTemplate {
  id: 'followup' | 'delivery' | 'invoice';
  label: string;
  title: string;
  description: string;
  priority: Priority;
}

export const TASK_TEMPLATES: readonly TaskTemplate[] = [
  {
    id: 'followup',
    label: 'Client follow-up',
    title: 'Client follow-up',
    description: 'Confirm feedback, outstanding questions, and the next steps with the client.',
    priority: 'medium',
  },
  {
    id: 'delivery',
    label: 'Delivery handoff',
    title: 'Delivery handoff',
    description: 'Review the final deliverables, prepare the files, and confirm the handoff.',
    priority: 'high',
  },
  {
    id: 'invoice',
    label: 'Invoice reminder',
    title: 'Invoice follow-up',
    description: 'Check the status of the submitted invoice and follow up with the client.',
    priority: 'medium',
  },
];
