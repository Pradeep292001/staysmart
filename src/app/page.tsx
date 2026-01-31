import { TopNav, CategoryNav } from '@/components/navigation';
import { HeroSection, WhyChooseUs } from '@/components/home';

export default function Home() {
  return (
    <>
      <TopNav />
      <CategoryNav />
      <main className="min-h-[calc(100vh-130px)]">
        {/* Hero Section with Search */}
        <HeroSection />

        {/* Why Choose Us Section */}
        <section className="page-background relative">
          <div className="page-accent-blob" aria-hidden="true" />
          <div className="page-warm-blob" aria-hidden="true" />
          <div className="page-rose-blob" aria-hidden="true" />
          <WhyChooseUs />
        </section>

        {/* Popular Destinations Teaser */}
        <section className="py-16 sm:py-20 bg-gray-50 dark:bg-slate-900/50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-10">
              <h2 className="text-2xl sm:text-3xl font-semibold text-gray-900 dark:text-white mb-3">
                Explore India
              </h2>
              <p className="text-gray-500 dark:text-gray-400">
                These popular destinations have a lot to offer
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              {[
                { name: 'Delhi', properties: '3,412' },
                { name: 'Mumbai', properties: '2,856' },
                { name: 'Bangalore', properties: '2,134' },
                { name: 'Goa', properties: '1,987' },
                { name: 'Jaipur', properties: '1,456' },
                { name: 'Tirupati', properties: '892' },
              ].map((city) => (
                <a
                  key={city.name}
                  href={`/search?destination=${city.name}`}
                  className="group block p-4 bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 hover:border-blue-500 dark:hover:border-blue-500 hover:shadow-md transition-all"
                >
                  <h3 className="font-semibold text-gray-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                    {city.name}
                  </h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                    {city.properties} properties
                  </p>
                </a>
              ))}
            </div>
          </div>
        </section>

        {/* Deals Banner */}
        <section className="py-12 sm:py-16 bg-gradient-to-r from-blue-600 to-blue-700 dark:from-blue-700 dark:to-blue-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h2 className="text-2xl sm:text-3xl font-semibold text-white mb-3">
              Save 15% or more
            </h2>
            <p className="text-blue-100 mb-6 max-w-2xl mx-auto">
              Sign up to unlock member-only deals and get access to exclusive discounts on your next stay.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <a
                href="/search"
                className="inline-flex items-center justify-center px-6 py-3 bg-white text-blue-600 font-medium rounded-lg hover:bg-blue-50 transition-colors"
              >
                Find deals
              </a>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="py-12 bg-slate-900 text-gray-400">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-8">
              <div>
                <h4 className="text-white font-medium mb-4">Support</h4>
                <ul className="space-y-2 text-sm">
                  <li><a href="#" className="hover:text-white transition-colors">Help Centre</a></li>
                  <li><a href="#" className="hover:text-white transition-colors">Safety information</a></li>
                  <li><a href="#" className="hover:text-white transition-colors">Cancellation options</a></li>
                </ul>
              </div>
              <div>
                <h4 className="text-white font-medium mb-4">Company</h4>
                <ul className="space-y-2 text-sm">
                  <li><a href="#" className="hover:text-white transition-colors">About us</a></li>
                  <li><a href="#" className="hover:text-white transition-colors">Careers</a></li>
                  <li><a href="#" className="hover:text-white transition-colors">Press</a></li>
                </ul>
              </div>
              <div>
                <h4 className="text-white font-medium mb-4">Terms & Settings</h4>
                <ul className="space-y-2 text-sm">
                  <li><a href="#" className="hover:text-white transition-colors">Privacy & cookies</a></li>
                  <li><a href="#" className="hover:text-white transition-colors">Terms & conditions</a></li>
                  <li><a href="#" className="hover:text-white transition-colors">Partner dispute</a></li>
                </ul>
              </div>
              <div>
                <h4 className="text-white font-medium mb-4">Partners</h4>
                <ul className="space-y-2 text-sm">
                  <li><a href="#" className="hover:text-white transition-colors">List your property</a></li>
                  <li><a href="#" className="hover:text-white transition-colors">Partner Hub</a></li>
                  <li><a href="#" className="hover:text-white transition-colors">Affiliate programme</a></li>
                </ul>
              </div>
            </div>

            <div className="pt-8 border-t border-slate-800 flex flex-col sm:flex-row justify-between items-center gap-4">
              <div className="flex items-center gap-2">
                <svg className="w-6 h-6 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                </svg>
                <span className="text-white font-semibold">StaySmart</span>
              </div>
              <p className="text-sm">
                &copy; {new Date().getFullYear()} StaySmart. All rights reserved.
              </p>
            </div>
          </div>
        </footer>
      </main>
    </>
  );
}
