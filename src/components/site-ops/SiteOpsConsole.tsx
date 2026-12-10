"use client";

import { useState } from "react";
import { Tabs } from "tdesign-react";
import { BookingListTab } from "@/components/site-ops/BookingListTab";
import { ScheduleWeekView } from "@/components/site-ops/ScheduleWeekView";
import { SyncExceptionsTab } from "@/components/site-ops/SyncExceptionsTab";
import { siteOpsApi, type SiteOpsApi } from "@/lib/api/site-ops-mock";

const { TabPanel } = Tabs;

interface SiteOpsConsoleProps {
  api?: SiteOpsApi;
}

export function SiteOpsConsole({ api = siteOpsApi }: SiteOpsConsoleProps) {
  const [tab, setTab] = useState("schedule");

  return (
    <section className="card p-4" data-testid="site-ops-console">
      <Tabs value={tab} onChange={(value) => setTab(String(value))} theme="card">
        <TabPanel value="schedule" label="参观排班">
          <ScheduleWeekView api={api} />
        </TabPanel>
        <TabPanel value="bookings" label="预约名单">
          <BookingListTab api={api} />
        </TabPanel>
        <TabPanel value="sync" label="同步异常">
          <SyncExceptionsTab api={api} />
        </TabPanel>
      </Tabs>
    </section>
  );
}
