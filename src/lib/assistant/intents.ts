import { Intent, AssistantContext, PageContext } from './types';

export const intents: Intent[] = [
  // Greeting
  {
    id: 'greeting',
    patterns: [/^(hi|hello|hey|howdy|hola)/i],
    keywords: ['hi', 'hello', 'hey'],
    response: "Hello! I'm here to help you find the perfect stay. What are you looking for today?",
    suggestions: ['Help me find a stay', 'Explain the rankings', 'Budget options'],
    priority: 10,
  },

  // Find a stay
  {
    id: 'find_stay',
    patterns: [/find.*(stay|hotel|room|place)/i, /looking for.*(stay|hotel|room)/i, /search/i],
    keywords: ['find', 'search', 'looking', 'book', 'reserve'],
    response: (ctx: AssistantContext) => {
      if (ctx.page === 'home') {
        return "Great! Use the search bar above to enter your destination, dates, and number of guests. I'll help you find the best options!";
      }
      if (ctx.page === 'search' || ctx.page === 'results') {
        return "You're on the right track! Enter your destination and dates in the search bar. Try adding keywords like 'budget', 'luxury', or 'pool' to your search for better results.";
      }
      return "To find a stay, head to the search page and enter your destination, check-in/check-out dates, and number of guests.";
    },
    suggestions: ['Budget stays', 'Luxury hotels', 'Family friendly'],
    priority: 9,
  },

  // Explain rankings/labels
  {
    id: 'explain_rankings',
    patterns: [/explain.*(rank|label|badge)/i, /what.*(best value|best overall|top rated)/i, /(rank|label|badge)/i],
    keywords: ['ranking', 'label', 'badge', 'best value', 'best overall', 'top rated'],
    response: `Our ranking labels help you choose:

• **Best Overall** - Highest combined score for price, rating, and amenities
• **Top Rated** - Highest guest ratings (9.0+)
• **Best Value** - Great amenities at a competitive price
• **Budget Pick** - Affordable options without compromising quality

These labels are calculated automatically based on each property's features.`,
    suggestions: ['Show budget options', 'Explain price trends', 'What is price confidence?'],
    priority: 8,
  },

  // Budget help
  {
    id: 'budget_help',
    patterns: [/budget|cheap|affordable|low.?cost|under.*₹/i],
    keywords: ['budget', 'cheap', 'affordable', 'inexpensive', 'economical'],
    response: `For budget-friendly stays:

1. Use keywords like "budget" or "under ₹3000" in your search
2. Look for properties with the "Budget Pick" label
3. Consider hostels or guesthouses for better rates
4. Book in advance for early-bird discounts

Tip: Check the price trend indicator - "Price drop" means it's a good time to book!`,
    suggestions: ['Show budget stays', 'What are price trends?', 'Best time to book'],
    priority: 7,
  },

  // Family stay
  {
    id: 'family_stay',
    patterns: [/family|kids|children|child.?friendly/i],
    keywords: ['family', 'kids', 'children', 'family-friendly'],
    response: `For family stays, I recommend looking for:

• Properties with "Family Rooms" or suites
• Amenities like pool, play area, or kids' activities
• Central locations with easy access to attractions
• Free breakfast options to save on meals

Search tip: Try "family friendly" or "pool" in your search to find suitable options.`,
    suggestions: ['Search family stays', 'Properties with pool', 'Central locations'],
    priority: 7,
  },

  // Romantic stay
  {
    id: 'romantic_stay',
    patterns: [/romantic|couple|honeymoon|anniversary|date/i],
    keywords: ['romantic', 'couple', 'honeymoon', 'anniversary'],
    response: `For a romantic getaway:

• Look for properties with spa services
• Beachfront or lake-view rooms add to the ambiance
• Boutique hotels often offer more personalized experiences
• Check for special packages (honeymoon, anniversary)

Search tip: Try "spa", "luxury", or specific scenic locations for the best romantic stays.`,
    suggestions: ['Luxury stays', 'Spa hotels', 'Beachfront properties'],
    priority: 7,
  },

  // Business travel
  {
    id: 'business_travel',
    patterns: [/business|work|corporate|meeting|conference/i],
    keywords: ['business', 'work', 'corporate', 'meeting'],
    response: `For business travel:

• Look for properties with "Business Center" amenity
• Free WiFi is essential - most listed properties have it
• Airport shuttle can save time and money
• Central locations reduce commute to meetings

Search tip: Try "business" in your search, or filter by amenities like WiFi and business center.`,
    suggestions: ['Business hotels', 'Airport shuttle', 'Central locations'],
    priority: 7,
  },

  // Price trends
  {
    id: 'price_trends',
    patterns: [/price.*(trend|drop|increase|change)/i, /when.*book/i, /best time/i],
    keywords: ['price trend', 'price drop', 'when to book', 'best time'],
    response: `Price trend indicators help you decide when to book:

• **Price drop** - Price is lower than usual, good time to book!
• **Average price** - Price is typical for this property
• **High demand** - Prices may be elevated due to demand

Tip: Properties showing "Price drop" combined with high ratings offer excellent value.`,
    suggestions: ['Show price drops', 'Explain demand signals', 'Budget options'],
    priority: 6,
  },

  // Price confidence
  {
    id: 'price_confidence',
    patterns: [/price.*(confidence|trust|reliable)/i, /good deal/i, /fair price/i],
    keywords: ['price confidence', 'good deal', 'fair price', 'trust'],
    response: `Price confidence indicates how the price compares to similar properties:

• **Good deal** - Priced below similar properties in the area
• **Fair price** - Competitive pricing for what you get
• **High for area** - Premium pricing, usually for luxury features

This helps you understand if you're getting value for money.`,
    suggestions: ['Show good deals', 'Explain rankings', 'Budget stays'],
    priority: 6,
  },

  // Demand signals
  {
    id: 'demand_signals',
    patterns: [/demand|popular|booked|availability/i, /limited/i, /often booked/i],
    keywords: ['demand', 'popular', 'availability', 'limited', 'often booked'],
    response: `Demand signals show property popularity:

• **Often booked** - Popular property that books up quickly
• **Limited availability** - Few rooms left, consider booking soon

These indicators help you make timely decisions, especially during peak seasons.`,
    suggestions: ['Show popular stays', 'Budget options', 'Explain cancellation'],
    priority: 6,
  },

  // Cancellation policy
  {
    id: 'cancellation',
    patterns: [/cancel|refund|policy|free cancel/i],
    keywords: ['cancellation', 'cancel', 'refund', 'policy'],
    response: `Cancellation policies vary by property:

• **Free cancellation** - Cancel without penalty before the deadline
• **Non-refundable** - Lower price but no refund if you cancel
• Check the specific policy on each property's detail page

Tip: If your plans are uncertain, prioritize properties with free cancellation.`,
    suggestions: ['Free cancellation stays', 'Explain check-in times', 'Contact support'],
    priority: 6,
  },

  // Amenities
  {
    id: 'amenities',
    patterns: [/amenities|facilities|wifi|pool|gym|spa|parking/i],
    keywords: ['amenities', 'facilities', 'wifi', 'pool', 'gym', 'spa', 'parking'],
    response: `Common amenities to look for:

• **Free WiFi** - Available at most properties
• **Pool** - Great for relaxation and families
• **Spa** - Perfect for luxury/romantic stays
• **Gym** - For fitness-conscious travelers
• **Parking** - Essential if you're driving
• **Airport Shuttle** - Convenient for business travelers

You can search by including amenity keywords like "pool" or "spa".`,
    suggestions: ['Stays with pool', 'Spa hotels', 'Free parking'],
    priority: 5,
  },

  // Check-in/check-out
  {
    id: 'checkin',
    patterns: [/check.?in|check.?out|arrival|departure/i],
    keywords: ['check-in', 'checkout', 'arrival', 'departure'],
    response: `Standard check-in/check-out times:

• **Check-in**: Usually 2:00 PM - 3:00 PM
• **Check-out**: Usually 11:00 AM - 12:00 PM

Early check-in or late check-out may be available on request. Check the property details page for specific times.`,
    suggestions: ['Explain cancellation', 'Contact support', 'Amenities info'],
    priority: 5,
  },

  // Help/support
  {
    id: 'help_support',
    patterns: [/help|support|contact|assist|problem|issue/i],
    keywords: ['help', 'support', 'contact', 'assist'],
    response: `I'm here to help! Here's what I can assist with:

• Finding the right stay for your needs
• Explaining rankings and labels
• Understanding price trends and deals
• Amenity and policy questions

What would you like to know?`,
    suggestions: ['Find a stay', 'Explain rankings', 'Budget help', 'Amenities'],
    priority: 4,
  },

  // Thanks
  {
    id: 'thanks',
    patterns: [/thank|thanks|thx|appreciate/i],
    keywords: ['thank', 'thanks', 'appreciate'],
    response: "You're welcome! Feel free to ask if you have any more questions. Happy travels!",
    suggestions: ['Find another stay', 'Explain rankings', 'Contact support'],
    priority: 3,
  },

  // Goodbye
  {
    id: 'goodbye',
    patterns: [/bye|goodbye|see you|later/i],
    keywords: ['bye', 'goodbye'],
    response: "Goodbye! Have a great trip. Come back anytime you need help finding a stay!",
    suggestions: [],
    priority: 3,
  },
];

export function getPageSuggestions(page: PageContext): string[] {
  switch (page) {
    case 'home':
      return ['Help me find a stay', 'Budget options', 'Luxury hotels', 'Family stays'];
    case 'search':
      return ['How to search?', 'Budget stays', 'Explain filters', 'Popular destinations'];
    case 'results':
      return ['Explain the labels', 'What is Best Value?', 'Price trends', 'Refine my search'];
    case 'details':
      return ['Explain amenities', 'Cancellation policy', 'Check-in times', 'Similar stays'];
    default:
      return ['Help me find a stay', 'Explain rankings', 'Budget options'];
  }
}

export function getWelcomeMessage(page: PageContext): string {
  switch (page) {
    case 'home':
      return "Welcome to StaySmart! I can help you find the perfect stay. What kind of trip are you planning?";
    case 'search':
      return "Need help with your search? I can suggest filters or explain our ranking system.";
    case 'results':
      return "Found some results! I can explain the labels like 'Best Value' or help you narrow down your choices.";
    case 'details':
      return "Looking at this property? I can explain the amenities, cancellation policy, or help you compare options.";
    default:
      return "Hi! I'm your StaySmart assistant. How can I help you today?";
  }
}
