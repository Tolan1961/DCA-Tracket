import { Link } from 'react-router-dom';
import {
  AlertTriangle, Coins, Repeat, ShieldAlert, BarChart3, BookOpen, ArrowRight, CheckCircle2,
} from 'lucide-react';
import AppHeader from '../components/layout/AppHeader';

const SECTIONS = [
  { id: 'what-is-crypto', label: 'What is crypto?' },
  { id: 'what-is-dca', label: 'What is DCA?' },
  { id: 'risks', label: 'Know the risks' },
  { id: 'reading-the-dashboard', label: 'Reading the dashboard' },
  { id: 'words', label: 'Words to know' },
];

function Card({ id, icon: Icon, color, title, children }) {
  return (
    <section
      id={id}
      className="rounded-xl p-6 scroll-mt-24"
      style={{ background: '#111827', border: '1px solid #1f2937' }}
    >
      <div className="flex items-center gap-3 mb-4">
        <div className="p-2 rounded-lg" style={{ background: color + '22' }}>
          <Icon size={20} style={{ color }} />
        </div>
        <h2 className="text-xl font-bold text-white">{title}</h2>
      </div>
      <div className="space-y-4 text-base leading-relaxed text-gray-300">{children}</div>
    </section>
  );
}

function Point({ children }) {
  return (
    <li className="flex gap-2">
      <CheckCircle2 size={18} className="shrink-0 mt-1" style={{ color: '#818cf8' }} />
      <span>{children}</span>
    </li>
  );
}

function ChartGuide({ name, children }) {
  return (
    <div className="rounded-lg p-4" style={{ background: '#0a0e1a', border: '1px solid #1f2937' }}>
      <h3 className="font-semibold text-white mb-1">{name}</h3>
      <p className="text-gray-400">{children}</p>
    </div>
  );
}

function Disclaimer() {
  return (
    <div
      role="note"
      aria-label="Risk warning"
      className="rounded-xl p-5 flex gap-3"
      style={{ background: '#451a0333', border: '1px solid #f59e0b66' }}
    >
      <AlertTriangle size={24} className="shrink-0" style={{ color: '#fbbf24' }} />
      <div className="text-base leading-relaxed text-amber-100">
        <p className="font-bold text-amber-300 mb-1">Please read this first</p>
        <p>
          This page is for learning only. It is <strong>not</strong> financial advice, and it does
          not tell you to buy anything. Crypto prices can go up and down very fast, and you can
          lose some or all of the money you put in. Only use money you can afford to lose. Never
          use money you need for rent, food, bills, or emergencies.
        </p>
        <p className="mt-2">
          The numbers on this app's dashboard are <strong>made up for practice</strong>. They are
          not real trades and do not show what will happen in the future.
        </p>
      </div>
    </div>
  );
}

export default function LearnPage() {
  return (
    <div className="min-h-screen" style={{ background: '#0a0e1a' }}>
      <AppHeader />

      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Intro */}
        <div>
          <div className="flex items-center gap-2 text-sm font-medium mb-2" style={{ color: '#818cf8' }}>
            <BookOpen size={16} />
            Beginner guide
          </div>
          <h1 className="text-3xl font-bold text-white mb-3">Learn the basics</h1>
          <p className="text-lg text-gray-300 leading-relaxed">
            New to crypto? You are in the right place. This short guide explains the main ideas in
            plain words. It takes about 10 minutes to read.
          </p>
        </div>

        <Disclaimer />

        {/* Table of contents */}
        <nav aria-label="On this page" className="rounded-xl p-5" style={{ background: '#111827', border: '1px solid #1f2937' }}>
          <p className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-3">On this page</p>
          <ol className="space-y-2 list-decimal list-inside text-base">
            {SECTIONS.map(s => (
              <li key={s.id}>
                <a href={`#${s.id}`} onClick={e => { e.preventDefault(); document.getElementById(s.id)?.scrollIntoView({ behavior: 'smooth' }); }} className="text-indigo-300 hover:text-white underline underline-offset-2">
                  {s.label}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        {/* 1. Crypto */}
        <Card id="what-is-crypto" icon={Coins} color="#f59e0b" title="1. What is crypto?">
          <p>
            <strong className="text-white">Crypto</strong> (short for cryptocurrency) is digital
            money. It only exists on computers. You cannot hold it in your hand like a dollar bill.
          </p>
          <p>
            Most money is run by a government or a bank. Crypto is different. It is tracked on a
            shared record called a <strong className="text-white">blockchain</strong>. Think of a
            blockchain as a public notebook. Thousands of computers around the world keep a copy,
            so it is very hard for one person to change it or cheat.
          </p>
          <p>Some well-known kinds of crypto (often called "coins") are:</p>
          <ul className="space-y-2">
            <Point><strong className="text-white">Bitcoin (BTC)</strong> – the first and best-known crypto.</Point>
            <Point><strong className="text-white">Ethereum (ETH)</strong> – a network that also runs apps and programs.</Point>
            <Point><strong className="text-white">Solana (SOL)</strong> and <strong className="text-white">Cardano (ADA)</strong> – newer networks that try to be faster or cheaper.</Point>
          </ul>
          <p>
            You do not have to buy a whole coin. You can buy a small piece, like $10 worth of
            Bitcoin.
          </p>
        </Card>

        {/* 2. DCA */}
        <Card id="what-is-dca" icon={Repeat} color="#10b981" title="2. What is dollar cost averaging (DCA)?">
          <p>
            <strong className="text-white">Dollar cost averaging</strong>, or{' '}
            <strong className="text-white">DCA</strong>, means putting in the{' '}
            <em>same amount of money</em> on a <em>regular schedule</em>, no matter what the price is.
            For example: $20 every week.
          </p>
          <p>Here is a simple example. You buy $20 of a coin each week for 3 weeks:</p>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm sm:text-base">
              <thead>
                <tr className="text-gray-400 border-b border-gray-700">
                  <th className="py-2 pr-4 font-medium">Week</th>
                  <th className="py-2 pr-4 font-medium">You spend</th>
                  <th className="py-2 pr-4 font-medium">Price of 1 coin</th>
                  <th className="py-2 font-medium">Coins you get</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-gray-800"><td className="py-2 pr-4">1</td><td className="py-2 pr-4">$20</td><td className="py-2 pr-4">$10</td><td className="py-2">2</td></tr>
                <tr className="border-b border-gray-800"><td className="py-2 pr-4">2</td><td className="py-2 pr-4">$20</td><td className="py-2 pr-4">$5 (price dropped)</td><td className="py-2">4</td></tr>
                <tr className="border-b border-gray-800"><td className="py-2 pr-4">3</td><td className="py-2 pr-4">$20</td><td className="py-2 pr-4">$20 (price rose)</td><td className="py-2">1</td></tr>
                <tr className="text-white font-semibold"><td className="py-2 pr-4">Total</td><td className="py-2 pr-4">$60</td><td className="py-2 pr-4"></td><td className="py-2">7 coins</td></tr>
              </tbody>
            </table>
          </div>
          <p>
            You paid $60 for 7 coins. That is about <strong className="text-white">$8.57 per coin</strong>{' '}
            on average. When the price was low, your $20 bought more. When it was high, your $20
            bought less.
          </p>
          <p className="font-semibold text-white">Why people use DCA:</p>
          <ul className="space-y-2">
            <Point>You do not have to guess the "best" day to buy. Nobody can do that reliably.</Point>
            <Point>It builds a steady habit with small amounts you plan ahead of time.</Point>
            <Point>It can lower stress, because one bad day matters less.</Point>
          </ul>
          <p className="rounded-lg p-3" style={{ background: '#0a0e1a', border: '1px solid #1f2937' }}>
            <strong className="text-amber-300">Important:</strong> DCA does <strong>not</strong>{' '}
            protect you from losing money. If a coin's price keeps falling, you will still lose money
            with DCA.
          </p>
        </Card>

        {/* 3. Risks */}
        <Card id="risks" icon={ShieldAlert} color="#ef4444" title="3. Know the risks">
          <ul className="space-y-3">
            <Point>
              <strong className="text-white">Prices swing a lot.</strong> A coin can lose half its
              value in a few weeks. Some coins have gone to zero.
            </Point>
            <Point>
              <strong className="text-white">No safety net.</strong> Money in a bank is often
              insured by the government. Crypto usually is not. If a crypto company fails, you may
              not get your money back.
            </Point>
            <Point>
              <strong className="text-white">Scams are common.</strong> Be careful of anyone who
              promises "guaranteed" profits, asks you to send crypto to "double" it, or rushes you to
              act fast. Real investments never promise a sure thing.
            </Point>
            <Point>
              <strong className="text-white">Lost passwords can mean lost money.</strong> If you lose
              your password or "recovery phrase", there may be no way to get your crypto back. Never
              share your recovery phrase with anyone, not even someone who says they work for an app.
            </Point>
            <Point>
              <strong className="text-white">Mistakes cannot be undone.</strong> If you send crypto to
              the wrong address, it is usually gone for good.
            </Point>
            <Point>
              <strong className="text-white">Fees and taxes.</strong> Apps charge fees to buy and
              sell. You may also owe taxes when you sell for a profit. Check the rules where you live.
            </Point>
          </ul>
          <p className="font-semibold text-white">Simple safety rules:</p>
          <ul className="space-y-2">
            <Point>Pay bills and save for emergencies first.</Point>
            <Point>Start small. Only use money you could lose without hurting your family.</Point>
            <Point>Use well-known, licensed apps. Turn on two-step login.</Point>
            <Point>If something sounds too good to be true, it is.</Point>
          </ul>
        </Card>

        {/* 4. Dashboard */}
        <Card id="reading-the-dashboard" icon={BarChart3} color="#6366f1" title="4. How to read the dashboard">
          <p>
            The <Link to="/" className="text-indigo-300 hover:text-white underline underline-offset-2">Dashboard</Link>{' '}
            shows a practice example of someone using DCA with four coins. Here is what each part means.
          </p>

          <div className="space-y-3">
            <ChartGuide name="Top cards (the boxes at the top)">
              <strong className="text-gray-200">Total Invested</strong> is all the money put in.{' '}
              <strong className="text-gray-200">Current Value</strong> is what the coins are worth
              today. <strong className="text-gray-200">Total P&amp;L</strong> means "profit and
              loss": the difference between the two. Green means up, red means down.{' '}
              <strong className="text-gray-200">Consistency Score</strong> shows how well the buying
              schedule was followed.
            </ChartGuide>
            <ChartGuide name="DCA Accumulation Over Time">
              Shows how many coins were collected over time. Each colored line is one coin. The line
              steps up each time a purchase is made. Use the buttons (1M, 3M, 6M, 1Y, All) to look at
              a shorter or longer time.
            </ChartGuide>
            <ChartGuide name="DCA Value Over Time">
              Shows what the coins were worth in dollars on each day. This line goes up and down
              with the price. If it is above the money you put in, you are ahead. If it is below,
              you are behind.
            </ChartGuide>
            <ChartGuide name="Cost Basis Distribution">
              "Cost basis" means the money you paid. This chart stacks the coins on top of each
              other, so the top edge shows the total money put in. It should rise slowly and
              steadily, because DCA puts in the same amount each time.
            </ChartGuide>
            <ChartGuide name="Per-Coin Detail">
              One card for each coin. Tap or click a card to see every purchase, the average price
              paid, and how that coin is doing.
            </ChartGuide>
            <ChartGuide name="DCA Purchase Calendar">
              Each small square is one day. A green square means a purchase was made that day.
              Darker green means a smaller amount, brighter green means a bigger amount. Empty means
              no purchase.
            </ChartGuide>
            <ChartGuide name="DCA Statistics Summary and DCA Comparison">
              Quick facts and a side-by-side table so you can compare the coins: how much went in,
              what it is worth, and the return. <strong className="text-gray-200">ROI</strong>{' '}
              ("return on investment") is the gain or loss as a percent. +10% means $100 became $110.
            </ChartGuide>
          </div>

          <p className="rounded-lg p-3" style={{ background: '#0a0e1a', border: '1px solid #1f2937' }}>
            <strong className="text-amber-300">Remember:</strong> all numbers on the dashboard are
            made up for practice. Good results in the past do not mean good results in the future.
          </p>
        </Card>

        {/* 5. Glossary */}
        <Card id="words" icon={BookOpen} color="#818cf8" title="5. Words to know">
          <dl className="space-y-3">
            {[
              ['Crypto / cryptocurrency', 'Digital money that is tracked on a blockchain instead of by a bank.'],
              ['Blockchain', 'A shared public record of every transaction, kept by many computers.'],
              ['Coin / token', 'One kind of crypto, like Bitcoin or Ethereum.'],
              ['DCA (dollar cost averaging)', 'Buying the same dollar amount on a regular schedule.'],
              ['Average cost', 'The total money you spent divided by the number of coins you got.'],
              ['P&L (profit and loss)', 'How much you are up or down. Current value minus money put in.'],
              ['ROI (return on investment)', 'Your gain or loss shown as a percent.'],
              ['Volatile', 'When a price moves up and down a lot, and fast.'],
              ['Wallet', 'An app or device that holds your crypto.'],
              ['Recovery phrase', 'A secret list of words that unlocks your wallet. Never share it.'],
            ].map(([term, def]) => (
              <div key={term}>
                <dt className="font-semibold text-white">{term}</dt>
                <dd className="text-gray-400">{def}</dd>
              </div>
            ))}
          </dl>
        </Card>

        {/* CTA */}
        <div className="text-center pt-2">
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-lg text-base font-semibold text-white transition-colors"
            style={{ background: '#6366f1' }}
          >
            Go to the Dashboard
            <ArrowRight size={18} />
          </Link>
        </div>

        <div className="text-center text-xs text-gray-600 pb-6">
          For education only. Not financial advice. Data on the dashboard is simulated.
        </div>
      </main>
    </div>
  );
}
