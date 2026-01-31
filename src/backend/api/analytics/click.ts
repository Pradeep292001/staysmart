import { StayLabel } from '@/backend/api/ranking/score';

export interface ClickEvent {
  eventId: string;
  stayId: string;
  stayName: string;
  position: number;
  label: StayLabel | null;
  searchQuery: string | null;
  intent: string | null;
  timestamp: number;
  sessionId: string;
}

export interface SearchImpressionEvent {
  eventId: string;
  searchId: string;
  query: string | null;
  intent: string | null;
  resultCount: number;
  results: {
    stayId: string;
    position: number;
    label: StayLabel | null;
  }[];
  timestamp: number;
  sessionId: string;
}

export interface LabelPerformance {
  label: StayLabel | null;
  impressions: number;
  clicks: number;
  ctr: number;
  avgPosition: number;
}

export interface PositionPerformance {
  position: number;
  impressions: number;
  clicks: number;
  ctr: number;
}

export interface AnalyticsSummary {
  totalImpressions: number;
  totalClicks: number;
  overallCtr: number;
  labelPerformance: LabelPerformance[];
  positionPerformance: PositionPerformance[];
  topClickedStays: {
    stayId: string;
    stayName: string;
    clicks: number;
    avgPosition: number;
  }[];
  recentClicks: ClickEvent[];
}

const clickEvents: ClickEvent[] = [];
const impressionEvents: SearchImpressionEvent[] = [];

function generateEventId(): string {
  return `evt_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
}

function generateSearchId(): string {
  return `srch_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}

function generateSessionId(): string {
  return `sess_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}

export function trackClick(params: {
  stayId: string;
  stayName: string;
  position: number;
  label: StayLabel | null;
  searchQuery?: string;
  intent?: string;
  sessionId?: string;
}): ClickEvent {
  const event: ClickEvent = {
    eventId: generateEventId(),
    stayId: params.stayId,
    stayName: params.stayName,
    position: params.position,
    label: params.label,
    searchQuery: params.searchQuery || null,
    intent: params.intent || null,
    timestamp: Date.now(),
    sessionId: params.sessionId || generateSessionId(),
  };

  clickEvents.push(event);

  if (process.env.NODE_ENV === 'development') {
    console.log('[Analytics] Click tracked:', {
      stayId: event.stayId,
      position: event.position,
      label: event.label,
    });
  }

  return event;
}

export function trackSearchImpression(params: {
  query?: string;
  intent?: string;
  results: {
    stayId: string;
    position: number;
    label: StayLabel | null;
  }[];
  sessionId?: string;
}): SearchImpressionEvent {
  const event: SearchImpressionEvent = {
    eventId: generateEventId(),
    searchId: generateSearchId(),
    query: params.query || null,
    intent: params.intent || null,
    resultCount: params.results.length,
    results: params.results,
    timestamp: Date.now(),
    sessionId: params.sessionId || generateSessionId(),
  };

  impressionEvents.push(event);

  if (process.env.NODE_ENV === 'development') {
    console.log('[Analytics] Impression tracked:', {
      searchId: event.searchId,
      resultCount: event.resultCount,
    });
  }

  return event;
}

export function calculateLabelPerformance(): LabelPerformance[] {
  const labels: (StayLabel | null)[] = ['Best Overall', 'Best Value', 'Closest', 'Top Rated', null];
  const performance: LabelPerformance[] = [];

  for (const label of labels) {
    let impressions = 0;
    let clicks = 0;
    let totalPosition = 0;

    for (const impression of impressionEvents) {
      for (const result of impression.results) {
        if (result.label === label) {
          impressions++;
        }
      }
    }

    for (const click of clickEvents) {
      if (click.label === label) {
        clicks++;
        totalPosition += click.position;
      }
    }

    performance.push({
      label,
      impressions,
      clicks,
      ctr: impressions > 0 ? Math.round((clicks / impressions) * 10000) / 100 : 0,
      avgPosition: clicks > 0 ? Math.round((totalPosition / clicks) * 10) / 10 : 0,
    });
  }

  return performance.sort((a, b) => b.ctr - a.ctr);
}

export function calculatePositionPerformance(): PositionPerformance[] {
  const maxPosition = 10;
  const performance: PositionPerformance[] = [];

  for (let pos = 1; pos <= maxPosition; pos++) {
    let impressions = 0;
    let clicks = 0;

    for (const impression of impressionEvents) {
      const hasPosition = impression.results.some((r) => r.position === pos);
      if (hasPosition) {
        impressions++;
      }
    }

    for (const click of clickEvents) {
      if (click.position === pos) {
        clicks++;
      }
    }

    performance.push({
      position: pos,
      impressions,
      clicks,
      ctr: impressions > 0 ? Math.round((clicks / impressions) * 10000) / 100 : 0,
    });
  }

  return performance;
}

export function getTopClickedStays(limit: number = 10): {
  stayId: string;
  stayName: string;
  clicks: number;
  avgPosition: number;
}[] {
  const stayClicks: Record<string, { stayName: string; clicks: number; totalPosition: number }> = {};

  for (const click of clickEvents) {
    if (!stayClicks[click.stayId]) {
      stayClicks[click.stayId] = {
        stayName: click.stayName,
        clicks: 0,
        totalPosition: 0,
      };
    }
    stayClicks[click.stayId].clicks++;
    stayClicks[click.stayId].totalPosition += click.position;
  }

  return Object.entries(stayClicks)
    .map(([stayId, data]) => ({
      stayId,
      stayName: data.stayName,
      clicks: data.clicks,
      avgPosition: Math.round((data.totalPosition / data.clicks) * 10) / 10,
    }))
    .sort((a, b) => b.clicks - a.clicks)
    .slice(0, limit);
}

export function getAnalyticsSummary(): AnalyticsSummary {
  const totalImpressions = impressionEvents.reduce((sum, e) => sum + e.resultCount, 0);
  const totalClicks = clickEvents.length;

  return {
    totalImpressions,
    totalClicks,
    overallCtr: totalImpressions > 0 ? Math.round((totalClicks / totalImpressions) * 10000) / 100 : 0,
    labelPerformance: calculateLabelPerformance(),
    positionPerformance: calculatePositionPerformance(),
    topClickedStays: getTopClickedStays(10),
    recentClicks: clickEvents.slice(-20).reverse(),
  };
}

export function getClicksByTimeRange(startTime: number, endTime: number): ClickEvent[] {
  return clickEvents.filter((e) => e.timestamp >= startTime && e.timestamp <= endTime);
}

export function getImpressionsByTimeRange(startTime: number, endTime: number): SearchImpressionEvent[] {
  return impressionEvents.filter((e) => e.timestamp >= startTime && e.timestamp <= endTime);
}

export function getLabelConversionRate(label: StayLabel | null): {
  label: StayLabel | null;
  impressions: number;
  clicks: number;
  conversionRate: number;
  competingLabels: {
    label: StayLabel | null;
    sharedImpressions: number;
    clickShare: number;
  }[];
} {
  let impressions = 0;
  let clicks = 0;
  const competingData: Record<string, { sharedImpressions: number; clicks: number }> = {};

  for (const impression of impressionEvents) {
    const hasLabel = impression.results.some((r) => r.label === label);
    if (hasLabel) {
      impressions++;

      for (const result of impression.results) {
        if (result.label !== label && result.label !== null) {
          if (!competingData[result.label]) {
            competingData[result.label] = { sharedImpressions: 0, clicks: 0 };
          }
          competingData[result.label].sharedImpressions++;
        }
      }
    }
  }

  for (const click of clickEvents) {
    if (click.label === label) {
      clicks++;
    }
  }

  const searchesWithLabel = new Set(
    impressionEvents
      .filter((imp) => imp.results.some((r) => r.label === label))
      .map((imp) => imp.searchId)
  );

  for (const click of clickEvents) {
    const impression = impressionEvents.find(
      (imp) => imp.sessionId === click.sessionId && searchesWithLabel.has(imp.searchId)
    );
    if (impression && click.label !== label && click.label !== null) {
      if (competingData[click.label]) {
        competingData[click.label].clicks++;
      }
    }
  }

  const competingLabels = Object.entries(competingData)
    .map(([competingLabel, data]) => ({
      label: competingLabel as StayLabel,
      sharedImpressions: data.sharedImpressions,
      clickShare: data.sharedImpressions > 0
        ? Math.round((data.clicks / data.sharedImpressions) * 10000) / 100
        : 0,
    }))
    .sort((a, b) => b.clickShare - a.clickShare);

  return {
    label,
    impressions,
    clicks,
    conversionRate: impressions > 0 ? Math.round((clicks / impressions) * 10000) / 100 : 0,
    competingLabels,
  };
}

export function getRankingEffectiveness(): {
  avgClickPosition: number;
  positionDistribution: { position: number; percentage: number }[];
  firstPositionCtr: number;
  topThreeCtr: number;
  labelLift: {
    label: StayLabel;
    ctrWithLabel: number;
    ctrWithoutLabel: number;
    lift: number;
  }[];
} {
  const totalClicks = clickEvents.length;
  const positionCounts: Record<number, number> = {};
  let totalPosition = 0;

  for (const click of clickEvents) {
    totalPosition += click.position;
    positionCounts[click.position] = (positionCounts[click.position] || 0) + 1;
  }

  const avgClickPosition = totalClicks > 0 ? Math.round((totalPosition / totalClicks) * 10) / 10 : 0;

  const positionDistribution = Object.entries(positionCounts)
    .map(([pos, count]) => ({
      position: parseInt(pos),
      percentage: Math.round((count / totalClicks) * 10000) / 100,
    }))
    .sort((a, b) => a.position - b.position);

  const positionPerf = calculatePositionPerformance();
  const firstPositionCtr = positionPerf.find((p) => p.position === 1)?.ctr || 0;
  const topThreeClicks = positionPerf.slice(0, 3).reduce((sum, p) => sum + p.clicks, 0);
  const topThreeImpressions = positionPerf.slice(0, 3).reduce((sum, p) => sum + p.impressions, 0);
  const topThreeCtr = topThreeImpressions > 0 ? Math.round((topThreeClicks / topThreeImpressions) * 10000) / 100 : 0;

  const labels: StayLabel[] = ['Best Overall', 'Best Value', 'Closest', 'Top Rated'];
  const labelLift = labels.map((label) => {
    const labelPerf = calculateLabelPerformance();
    const withLabel = labelPerf.find((p) => p.label === label);
    const withoutLabel = labelPerf.find((p) => p.label === null);

    const ctrWithLabel = withLabel?.ctr || 0;
    const ctrWithoutLabel = withoutLabel?.ctr || 0;
    const lift = ctrWithoutLabel > 0
      ? Math.round(((ctrWithLabel - ctrWithoutLabel) / ctrWithoutLabel) * 10000) / 100
      : 0;

    return {
      label,
      ctrWithLabel,
      ctrWithoutLabel,
      lift,
    };
  });

  return {
    avgClickPosition,
    positionDistribution,
    firstPositionCtr,
    topThreeCtr,
    labelLift,
  };
}

export function clearAnalytics(): void {
  clickEvents.length = 0;
  impressionEvents.length = 0;
}

export function getClickEvents(): ClickEvent[] {
  return [...clickEvents];
}

export function getImpressionEvents(): SearchImpressionEvent[] {
  return [...impressionEvents];
}
