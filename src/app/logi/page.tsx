'use client';

import { AppLayout } from '@/components/AppLayout';
import { AuditLogViewer } from '@/components/audit';

export default function LogiPage() {
  return (
    <AppLayout title="Logi systemowe">
      <AuditLogViewer />
    </AppLayout>
  );
}
