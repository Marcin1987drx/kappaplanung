'use client';

import { AppLayout } from "@/components/AppLayout";
import SimpleSchedule from "@/components/SimpleSchedule";
import { StoreInitializer } from "@/lib/store-initializer";

export default function Home() {
  return (
    <AppLayout title="Grafik Tygodniowy">
      <StoreInitializer>
        <div className="flex-1 overflow-hidden p-4">
          <SimpleSchedule />
        </div>
      </StoreInitializer>
    </AppLayout>
  );
}
