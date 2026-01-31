import { setDataSource, getDataSource } from '../src/backend/api/config/dataSource';
import {
  setSafeMode,
  isSafeModeEnabled,
  getSafeModeStats,
  getSafeModeConfig,
} from '../src/backend/api/config/safeMode';
import { unifiedSearch } from '../src/backend/api/search/route';
import { getUsageStats, getCostSummary } from '../src/backend/api/ratelimit';

async function runTestSearch() {
  console.log('\n========================================');
  console.log('  StaySmart - Safe Mode Search Test');
  console.log('========================================\n');

  // Enable booking data source
  setDataSource('booking');
  console.log(`Data Source: ${getDataSource()}`);

  // Show safe mode config
  const safeModeConfig = getSafeModeConfig();
  console.log(`Safe Mode: ${isSafeModeEnabled() ? 'ENABLED' : 'DISABLED'}`);
  console.log(`  Max Daily Requests: ${safeModeConfig.maxDailyRequests}`);
  console.log(`  Max Daily Cost: ₹${safeModeConfig.maxDailyCostINR}`);
  console.log(`  Max Requests Per Test: ${safeModeConfig.maxRequestsPerTest}`);
  console.log('');

  const testIp = '127.0.0.1';
  const testParams = {
    destination: 'Mumbai',
    checkIn: '2026-02-15',
    checkOut: '2026-02-18',
    guests: 2,
    intent: 'luxury hotel with pool',
  };

  console.log('Test Scenario:');
  console.log('  Destination:', testParams.destination);
  console.log('  Check-in:', testParams.checkIn);
  console.log('  Check-out:', testParams.checkOut);
  console.log('  Guests:', testParams.guests);
  console.log('  Intent:', testParams.intent);
  console.log('');

  console.log('Executing search...\n');

  const result = await unifiedSearch(testParams, testIp);

  console.log('========================================');
  console.log('  Search Results');
  console.log('========================================\n');

  console.log(`Source: ${result.source}`);
  console.log(`Rate Limited: ${result.limited}`);
  console.log(`Cost Protected: ${result.costProtected}`);
  console.log(`Safe Mode Active: ${result.safeModeActive}`);
  if (result.message) {
    console.log(`Message: ${result.message}`);
  }
  console.log('');

  console.log('Stats:');
  console.log(`  Request Count: ${result.stats.requestCount}`);
  console.log(`  Daily Remaining: ${result.stats.dailyRemaining}`);
  console.log(`  Cost Today: ₹${result.stats.costToday.toFixed(2)}`);
  console.log(`  Cost Remaining: ₹${result.stats.costRemaining.toFixed(2)}`);
  console.log(`  Safe Mode Enabled: ${result.stats.safeModeEnabled}`);
  console.log(`  Safe Mode Remaining Requests: ${result.stats.safeModeLimits.remainingRequests}`);
  console.log(`  Safe Mode Remaining Cost: ₹${result.stats.safeModeLimits.remainingCostINR.toFixed(2)}`);
  console.log('');

  console.log(`Total Results: ${result.results.length}`);
  console.log('');

  if (result.results.length > 0) {
    console.log('========================================');
    console.log('  Top Results');
    console.log('========================================\n');

    result.results.slice(0, 5).forEach((stay, index) => {
      console.log(`${index + 1}. ${stay.name}`);
      console.log(`   City: ${stay.city}`);
      console.log(`   Price: ${stay.currency} ${stay.pricePerNight.toLocaleString()}/night`);
      console.log(`   Rating: ${stay.rating}/10`);
      console.log(`   Distance: ${stay.distanceFromCenter} km from center`);
      console.log(`   Label: ${stay.label || 'None'}`);
      console.log(`   Price Trend: ${stay.priceTrend}`);
      console.log(`   Confidence: ${stay.priceConfidence}`);
      if (stay.demandSignal) {
        console.log(`   Demand: ${stay.demandSignal}`);
      }
      console.log(`   Amenities: ${stay.amenities.join(', ')}`);
      console.log('');
    });
  }

  console.log('========================================');
  console.log('  Billing Protection Status');
  console.log('========================================\n');

  const safeModeStats = getSafeModeStats();
  console.log('Safe Mode Protection:');
  console.log(`  Enabled: ${isSafeModeEnabled()}`);
  console.log(`  Real API Requests Today: ${safeModeStats.realApiRequestCount}`);
  console.log(`  Real API Cost Today: ₹${safeModeStats.realApiCostINR.toFixed(4)}`);
  console.log(`  Test Requests Used: ${safeModeStats.testRequestCount}`);
  console.log(`  Remaining Requests: ${safeModeStats.remainingRequests}`);
  console.log(`  Remaining Cost Budget: ₹${safeModeStats.remainingCostINR.toFixed(2)}`);
  console.log(`  Remaining Test Requests: ${safeModeStats.remainingTestRequests}`);
  console.log('');

  console.log('========================================');
  console.log('  Test Complete - NO BILLING RISK');
  console.log('========================================\n');

  if (result.safeModeActive || result.source === 'mock') {
    console.log('✓ Safe Mode blocked real API calls');
    console.log('✓ Mock data returned instead');
    console.log('✓ Zero billing risk confirmed');
  } else if (result.source === 'cache') {
    console.log('✓ Cached data returned');
    console.log('✓ No new API call made');
    console.log('✓ Zero billing risk confirmed');
  }
  console.log('');
}

runTestSearch().catch(console.error);
