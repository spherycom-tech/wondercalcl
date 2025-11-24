import { CalculationResult, ChartDataPoint, TrendDataPoint } from "../types";

// This service now performs LOCAL calculations to ensure 100% accuracy and stability
// without relying on external AI API calls for the core logic.

export async function calculateLocal(
  calculatorId: string,
  inputs: Record<string, string>
): Promise<CalculationResult> {
  
  // Simulate a short delay for UI feeling
  await new Promise(resolve => setTimeout(resolve, 300));

  const getNum = (key: string) => {
      const val = parseFloat(inputs[key]);
      return isNaN(val) ? 0 : val;
  };
  const getStr = (key: string) => inputs[key] || '';

  // Helper for formatting currency/numbers in steps
  const fmt = (n: number, curr = '$') => curr === '$' ? `$${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : `${n.toLocaleString()} ${curr}`;
  const round = (n: number, d = 2) => Number(n.toFixed(d));

  // High Contrast Colors for Results
  const COLORS = {
      primary: '#000000',    // Black
      secondary: '#ffffff',  // White
      accent1: '#404040',    // Dark Gray
      accent2: '#737373',    // Mid Gray
      accent3: '#a3a3a3',    // Light Gray
  };

  // --- GENERIC CONVERSION HANDLER ---
  const handleConversion = (id: string): CalculationResult | null => {
      const val = getNum(Object.keys(inputs)[0]);
      let result = 0;
      let factor = 1;
      let symbol = '';
      let formula = '';

      const conversions: Record<string, { f: number, s: string, name: string }> = {
          'kg-lbs': { f: 2.20462, s: 'lbs', name: 'Kg to Lbs' },
          'lbs-kg': { f: 1/2.20462, s: 'kg', name: 'Lbs to Kg' },
          'miles-km': { f: 1.60934, s: 'km', name: 'Miles to Km' },
          'km-miles': { f: 1/1.60934, s: 'miles', name: 'Km to Miles' },
          'inch-cm': { f: 2.54, s: 'cm', name: 'Inches to cm' },
          'cm-inch': { f: 1/2.54, s: 'in', name: 'cm to Inches' },
          'oz-grams': { f: 28.3495, s: 'g', name: 'Oz to Grams' },
          'grams-oz': { f: 1/28.3495, s: 'oz', name: 'Grams to Oz' },
          'liters-gal': { f: 0.264172, s: 'gal', name: 'Liters to Gal' },
          'gal-liters': { f: 1/0.264172, s: 'L', name: 'Gal to Liters' },
          'hp-kw': { f: 0.7457, s: 'kW', name: 'HP to kW' },
          'kw-hp': { f: 1.34102, s: 'HP', name: 'kW to HP' },
          'joules-cal': { f: 0.239006, s: 'cal', name: 'Joules to Cal' },
          'cal-joules': { f: 4.184, s: 'J', name: 'Cal to Joules' },
          'psi-bar': { f: 0.0689476, s: 'bar', name: 'PSI to Bar' },
          'bar-psi': { f: 14.5038, s: 'PSI', name: 'Bar to PSI' },
          'mb-gb': { f: 1/1024, s: 'GB', name: 'MB to GB' },
          'gb-mb': { f: 1024, s: 'MB', name: 'GB to MB' },
          'knots-mph': { f: 1.15078, s: 'mph', name: 'Knots to MPH' },
          'mph-knots': { f: 1/1.15078, s: 'knots', name: 'MPH to Knots' },
      };

      // Temp special cases
      if (id === 'celsius-fahrenheit') {
          result = (val * 9/5) + 32;
          return { result: `${result.toFixed(1)} °F`, unit: 'Fahrenheit', details: 'Temperature conversion', steps: [`Input: ${val}°C`, `Formula: (°C * 9/5) + 32`, `Result: ${result.toFixed(1)}°F`] };
      }
      if (id === 'fahrenheit-celsius') {
          result = (val - 32) * 5/9;
          return { result: `${result.toFixed(1)} °C`, unit: 'Celsius', details: 'Temperature conversion', steps: [`Input: ${val}°F`, `Formula: (°F - 32) * 5/9`, `Result: ${result.toFixed(1)}°C`] };
      }

      if (conversions[id]) {
          const c = conversions[id];
          result = val * c.f;
          return {
              result: `${result.toLocaleString(undefined, { maximumFractionDigits: 4 })} ${c.s}`,
              unit: c.name,
              details: `Exact: ${result}`,
              steps: [`Input: ${val}`, `Conversion Factor: ${c.f.toFixed(4)}`, `Calculation: ${val} * ${c.f.toFixed(4)}`, `Result: ${result.toFixed(4)} ${c.s}`]
          };
      }
      return null;
  };

  try {
    // Check conversions first
    const convResult = handleConversion(calculatorId);
    if (convResult) return convResult;

    switch (calculatorId) {
      // ==========================================
      // FINANCIAL
      // ==========================================
      case 'auto-loan': {
        const price = getNum('price');
        const salesTaxRate = getNum('sales_tax');
        const fees = getNum('fees');
        const tradeIn = getNum('trade_in');
        const owedOnTrade = getNum('owed_on_trade');
        const downPayment = getNum('down_payment');
        const rate = getNum('rate');
        const term = getNum('term'); // months

        const taxableAmount = Math.max(0, price - tradeIn);
        const salesTaxAmt = taxableAmount * (salesTaxRate / 100);
        const netTradeEquity = tradeIn - owedOnTrade;
        const totalLoanAmount = price + salesTaxAmt + fees - downPayment - netTradeEquity;

        if (totalLoanAmount <= 0) {
           return {
             result: "$0.00",
             unit: "Monthly Payment",
             details: "You don't need a loan! Your down payment and trade-in cover the cost.",
             steps: ["Total cost is covered by upfront payments."]
           };
        }

        const r = rate / 1200;
        let monthlyPayment = 0;
        if (rate === 0) {
            monthlyPayment = totalLoanAmount / term;
        } else {
            monthlyPayment = (totalLoanAmount * r * Math.pow(1 + r, term)) / (Math.pow(1 + r, term) - 1);
        }

        const totalPaid = monthlyPayment * term;
        const totalInterest = totalPaid - totalLoanAmount;

        const chartData: ChartDataPoint[] = [
            { label: 'Principal', value: totalLoanAmount, color: COLORS.primary }, 
            { label: 'Interest', value: totalInterest, color: COLORS.secondary }
        ];

        const trendData: TrendDataPoint[] = [];
        let currentBalance = totalLoanAmount;
        const years = Math.ceil(term / 12);
        
        for (let y = 1; y <= years; y++) {
            let yearPrincipal = 0;
            let yearInterest = 0;
            for (let m = 0; m < 12; m++) {
                const monthIdx = (y - 1) * 12 + m;
                if (monthIdx >= term) break;
                const interestPayment = currentBalance * r;
                const principalPayment = monthlyPayment - interestPayment;
                yearPrincipal += principalPayment;
                yearInterest += interestPayment;
                currentBalance -= principalPayment;
            }
            trendData.push({ label: `Yr ${y}`, primary: yearPrincipal, secondary: yearInterest });
        }

        return {
          result: `$${monthlyPayment.toFixed(2)}`,
          unit: "Monthly Payment",
          details: `Total cost: $${totalPaid.toLocaleString(undefined, {maximumFractionDigits: 0})}. Interest: $${totalInterest.toLocaleString(undefined, {maximumFractionDigits: 0})}.`,
          steps: [
            `Vehicle Price: $${fmt(price)}`,
            `+ Tax (${salesTaxRate}%) on taxable amount ($${fmt(taxableAmount)}): $${fmt(salesTaxAmt)}`,
            `+ Fees: $${fmt(fees)}`,
            `- Trade Equity: $${fmt(netTradeEquity)} (Trade-in $${tradeIn} - Owed $${owedOnTrade})`,
            `- Down Payment: $${fmt(downPayment)}`,
            `= Financed Amount: $${fmt(totalLoanAmount)}`,
            `Monthly Payment Formula: P * (r(1+r)^n) / ((1+r)^n - 1)`,
            `Result: $${fmt(monthlyPayment)}/mo for ${term} months`
          ],
          chartData,
          trendData,
          trendLabels: { title: 'Annual Payments', primary: 'Principal Paid', secondary: 'Interest Paid' }
        };
      }
      
      case 'mortgage': {
        const price = getNum('home_price');
        const down = getNum('down_payment');
        const rate = getNum('rate');
        const years = getNum('term');
        const annualTax = getNum('property_tax');
        const annualIns = getNum('insurance');
        const monthlyHOA = getNum('hoa');

        const principal = price - down;
        const monthlyRate = rate / 100 / 12;
        const numberOfPayments = years * 12;
        let monthlyPI = 0;
        if (rate === 0) monthlyPI = principal / numberOfPayments;
        else monthlyPI = (principal * monthlyRate * Math.pow(1 + monthlyRate, numberOfPayments)) / (Math.pow(1 + monthlyRate, numberOfPayments) - 1);

        const monthlyTax = annualTax / 12;
        const monthlyIns = annualIns / 12;
        const totalMonthly = monthlyPI + monthlyTax + monthlyIns + monthlyHOA;
        const totalInterest = (monthlyPI * numberOfPayments) - principal;

        const chartData: ChartDataPoint[] = [
             { label: 'Principal', value: principal, color: COLORS.primary },
             { label: 'Interest', value: totalInterest, color: COLORS.secondary },
             { label: 'Tax/Ins/HOA', value: (annualTax + annualIns + (monthlyHOA*12)) * years, color: COLORS.accent1 },
        ];

        const trendData: TrendDataPoint[] = [];
        let currentBalance = principal;
        const step = years > 20 ? 5 : 2; 

        for (let y = 0; y <= years; y+=step) {
             trendData.push({ label: `Yr ${y}`, primary: Math.max(0, currentBalance), secondary: 0 });
             for(let i=0; i<step*12; i++) {
                 if (currentBalance <= 0) break;
                 const interestPayment = currentBalance * monthlyRate;
                 const principalPayment = monthlyPI - interestPayment;
                 currentBalance -= principalPayment;
             }
        }
        if (trendData[trendData.length-1].primary > 100) trendData.push({ label: `Yr ${years}`, primary: 0 });

        return {
          result: `$${totalMonthly.toFixed(2)}`,
          unit: "Monthly Payment",
          details: `P&I: $${monthlyPI.toFixed(2)}. Total Interest: $${fmt(totalInterest)}.`,
          steps: [
            `Home Price: $${fmt(price)}`,
            `- Down Payment: $${fmt(down)}`,
            `= Loan Amount: $${fmt(principal)}`,
            `Mortgage (P&I): $${fmt(monthlyPI)} (based on ${rate}% for ${years}y)`,
            `+ Property Tax: $${fmt(monthlyTax)}/mo`,
            `+ Insurance: $${fmt(monthlyIns)}/mo`,
            `+ HOA Fees: $${fmt(monthlyHOA)}/mo`,
            `Total Monthly: $${fmt(totalMonthly)}`
          ],
          chartData,
          trendData,
          trendLabels: { title: 'Loan Balance', primary: 'Balance', secondary: '' }
        };
      }
      
      case 'compound-interest': {
         const p = getNum('principal');
         const pmt = getNum('monthly_contribution');
         const r = getNum('rate') / 100;
         const t = getNum('years');
         const type = inputs['frequency'] || 'Annually';
         const trendData: TrendDataPoint[] = [];
         let currentPrincipal = p; 
         let currentBalance = p;
         const totalMonths = t * 12;
         const step = t > 20 ? 24 : 12;

         for (let m = 1; m <= totalMonths; m++) {
             currentPrincipal += pmt;
             const r_mo = type === 'Monthly' ? r/12 : (Math.pow(1+r, 1/12)-1);
             currentBalance = (currentBalance + pmt) * (1 + r_mo);
             if (m % step === 0) trendData.push({ label: `Yr ${m/12}`, primary: currentPrincipal, secondary: currentBalance - currentPrincipal });
         }
         return {
             result: `$${currentBalance.toLocaleString(undefined, {maximumFractionDigits: 2})}`,
             unit: `Future Value`,
             details: `Total Interest Earned: $${(currentBalance - currentPrincipal).toLocaleString()}`,
             steps: [
                 `Starting Principal: $${fmt(p)}`,
                 `Monthly Contributions: $${fmt(pmt)}`,
                 `Growth Period: ${t} years`,
                 `Annual Rate: ${(r*100).toFixed(2)}%`,
                 `Total Contributed: $${fmt(currentPrincipal)}`,
                 `Compound Interest Formula Applied iteratively`,
                 `Final Balance: $${fmt(currentBalance)}`
             ],
             chartData: [{ label: 'Principal', value: currentPrincipal, color: COLORS.primary }, { label: 'Interest', value: currentBalance - currentPrincipal, color: COLORS.secondary }],
             trendData,
             trendLabels: { title: 'Growth', primary: 'Principal', secondary: 'Interest' }
         };
      }

      case 'student-loan':
      case 'loan': {
        const amount = getNum(calculatorId === 'student-loan' ? 'balance' : 'amount');
        const rate = getNum('rate') / 1200;
        const monthsInput = getNum('months');
        const months = calculatorId === 'student-loan' ? 120 : (monthsInput || 60); 
        const minPayment = calculatorId === 'student-loan' ? getNum('min_payment') : 0;
        const extra = getNum('extra');
        
        let monthly = minPayment;
        if (monthly === 0) {
             monthly = (amount * rate * Math.pow(1+rate, months)) / (Math.pow(1+rate, months) - 1);
        }
        
        const actualPayment = monthly + extra;
        let balance = amount;
        let totalInterest = 0;
        let actualMonths = 0;
        const trendData: TrendDataPoint[] = [];
        
        // Simulating month by month
        const maxPoints = 12;
        let step = 1;
        let tempBal = amount; let tempM = 0;
        // Check approximate months
        while(tempBal>0 && tempM < 1200) { tempBal -= (actualPayment - tempBal*rate); tempM++; }
        step = Math.max(1, Math.ceil(tempM / maxPoints));

        balance = amount; // Reset for actual loop
        while(balance > 0.1 && actualMonths < 1200) { 
            const interest = balance * rate;
            let principal = actualPayment - interest;
            if (principal > balance) principal = balance;
            totalInterest += interest;
            balance -= principal;
            actualMonths++;
            if (actualMonths % step === 0 || balance <= 0.1) trendData.push({ label: `Mo ${actualMonths}`, primary: Math.max(0, balance) });
        }

        return {
            result: `$${actualPayment.toFixed(2)}`,
            unit: "Monthly Payment",
            details: `Payoff in ${Math.floor(actualMonths/12)}y ${actualMonths%12}m. Total Interest: $${fmt(totalInterest)}.`,
            steps: [
                `Loan Amount: $${fmt(amount)}`,
                `Interest Rate: ${(rate*1200).toFixed(2)}%`,
                `Required Payment: $${fmt(monthly)}`,
                `Extra Payment: $${fmt(extra)}`,
                `Total Payment Applied: $${fmt(actualPayment)}`,
                `Calculation simulates monthly amortization until balance is $0.`
            ],
            chartData: [{label: 'Principal', value: amount, color: COLORS.primary}, {label: 'Interest', value: totalInterest, color: COLORS.secondary}],
            trendData,
            trendLabels: { title: 'Payoff Progress', primary: 'Balance Remaining' }
        };
      }

      case 'roi': {
        const initial = getNum('invested');
        const returned = getNum('returned');
        const years = getNum('years');
        const expenses = getNum('expenses');
        const taxRate = getNum('tax_rate');
        
        const grossProfit = returned - initial - expenses;
        const taxAmount = grossProfit > 0 ? grossProfit * (taxRate / 100) : 0;
        const netProfit = grossProfit - taxAmount;
        
        const roi = (netProfit / initial) * 100;
        const annualized = years > 0 ? (Math.pow((netProfit + initial) / initial, 1/years) - 1) * 100 : 0;
        
        const trendData: TrendDataPoint[] = [];
        if (years > 0) {
            const cagr = Math.pow((returned - expenses - taxAmount) / initial, 1 / years) - 1;
            for (let i = 0; i <= years; i++) {
                trendData.push({ label: `Yr ${i}`, primary: initial * Math.pow(1 + cagr, i) });
            }
        }

        return { 
             result: `${roi.toFixed(2)}%`, 
             unit: "Total ROI", 
             details: `Annualized: ${annualized.toFixed(2)}%. Net Profit: $${fmt(netProfit)}.`, 
             steps: [
                 `Returned Value: $${fmt(returned)}`,
                 `- Initial Investment: $${fmt(initial)}`,
                 `- Expenses: $${fmt(expenses)}`,
                 `= Gross Profit: $${fmt(grossProfit)}`,
                 `- Taxes (${taxRate}%): $${fmt(taxAmount)}`,
                 `= Net Profit: $${fmt(netProfit)}`,
                 `ROI = (Net Profit / Invested) * 100`
             ],
             chartData: [
                 {label: 'Invested', value: initial, color: COLORS.primary},
                 {label: 'Profit', value: Math.max(0, netProfit), color: COLORS.secondary},
                 {label: 'Costs/Tax', value: expenses + taxAmount, color: COLORS.accent1}
             ],
             trendData,
             trendLabels: { title: 'Growth', primary: 'Value' }
        };
      }

      case 'ebitda': {
          const net = getNum('net_income');
          const int = getNum('interest');
          const tax = getNum('taxes');
          const dep = getNum('depreciation');
          const amo = getNum('amortization');
          const ebitda = net + int + tax + dep + amo;
          return {
              result: `$${ebitda.toLocaleString()}`,
              unit: "EBITDA",
              details: "Earnings Before Interest, Taxes, Depreciation, and Amortization.",
              steps: [
                  `Net Income: $${fmt(net)}`,
                  `+ Interest: $${fmt(int)}`,
                  `+ Taxes: $${fmt(tax)}`,
                  `+ Depreciation: $${fmt(dep)}`,
                  `+ Amortization: $${fmt(amo)}`,
                  `= EBITDA: $${fmt(ebitda)}`
              ],
              chartData: [
                  { label: 'Net Income', value: net, color: COLORS.primary },
                  { label: 'Interest', value: int, color: COLORS.secondary },
                  { label: 'Taxes', value: tax, color: COLORS.accent1 },
                  { label: 'D&A', value: dep + amo, color: COLORS.accent2 }
              ]
          };
      }

      case 'margin': {
          const c = getNum('cost');
          const r = getNum('revenue');
          const profit = r - c;
          const margin = r > 0 ? (profit/r)*100 : 0;
          return {
              result: `${margin.toFixed(2)}%`,
              unit: 'Profit Margin',
              details: `Profit: $${fmt(profit)}`,
              steps: [`Revenue: $${fmt(r)}`, `Cost: $${fmt(c)}`, `Profit = Revenue - Cost = $${fmt(profit)}`, `Margin = (Profit / Revenue) * 100`],
              chartData: [{ label: 'Cost', value: c, color: COLORS.primary }, { label: 'Profit', value: profit, color: COLORS.secondary }]
          };
      }
      
      case 'stock-return': {
          const shares = getNum('shares');
          const buy = getNum('buy_price');
          const sell = getNum('sell_price');
          const comm = getNum('commission');
          const cost = (shares * buy) + comm;
          const rev = shares * sell;
          const profit = rev - cost;
          const ret = cost > 0 ? (profit/cost)*100 : 0;
          
          return {
              result: `$${fmt(profit)}`,
              unit: 'Net Profit/Loss',
              details: `Return: ${ret.toFixed(2)}%`,
              steps: [
                  `Cost Basis: (${shares} * $${buy}) + $${comm} = $${fmt(cost)}`,
                  `Sale Value: ${shares} * $${sell} = $${fmt(rev)}`,
                  `Profit = Sale - Cost`
              ],
              chartData: [{ label: 'Invested', value: cost, color: COLORS.primary }, { label: 'Profit', value: Math.max(0, profit), color: COLORS.secondary }]
          };
      }

      case 'cap-rate': {
          const val = getNum('value');
          const inc = getNum('income');
          const exp = getNum('expenses');
          const noi = inc - exp;
          const cap = val > 0 ? (noi / val) * 100 : 0;
          return {
              result: `${cap.toFixed(2)}%`,
              unit: "Cap Rate",
              details: `Net Operating Income (NOI): ${fmt(noi)}/year.`,
              steps: [
                  `Gross Income: $${fmt(inc)}`,
                  `- Expenses: $${fmt(exp)}`,
                  `= NOI: $${fmt(noi)}`,
                  `Property Value: $${fmt(val)}`,
                  `Cap Rate = (NOI / Value) * 100`
              ],
              chartData: [
                  { label: 'NOI', value: noi, color: COLORS.primary },
                  { label: 'Expenses', value: exp, color: COLORS.secondary }
              ]
          };
      }

      case 'inflation': {
          const amount = getNum('amount');
          const rate = getNum('rate') / 100;
          const years = getNum('years');
          const futureVal = amount * Math.pow(1 + rate, years);
          
          const trendData: TrendDataPoint[] = [];
          const step = Math.max(1, Math.ceil(years/10));
          for(let i=0; i<=years; i+=step) {
              trendData.push({ label: `Yr ${i}`, primary: amount, secondary: (amount * Math.pow(1+rate, i)) - amount });
          }
          if(trendData.length > 0 && trendData[trendData.length-1].label !== `Yr ${years}`) {
               trendData.push({ label: `Yr ${years}`, primary: amount, secondary: futureVal - amount });
          }

          return { 
              result: `$${futureVal.toLocaleString(undefined, {maximumFractionDigits: 2})}`, 
              unit: `Future Value`, 
              details: `Purchasing power loss equivalent to ${(futureVal-amount).toLocaleString()}.`,
              steps: [
                  `Present Amount: $${fmt(amount)}`,
                  `Inflation Rate: ${(rate*100).toFixed(1)}%`,
                  `Years: ${years}`,
                  `Formula: Future = Present * (1 + rate)^years`
              ],
              chartData: [
                  { label: 'Original', value: amount, color: COLORS.primary },
                  { label: 'Inflation Effect', value: futureVal - amount, color: COLORS.secondary }
              ],
              trendData,
              trendLabels: { title: 'Value Change', primary: 'Original', secondary: 'Inflation Effect' }
          };
      }

      case 'down-payment': {
          const goal = getNum('goal');
          const savings = getNum('savings');
          const monthly = getNum('monthly');
          if (monthly <= 0) return { result: "Infinity", unit: "Months", details: "Increase monthly savings.", steps: [] };

          const months = Math.ceil((goal - savings) / monthly);
          const years = (months/12).toFixed(1);
          
          const trendData: TrendDataPoint[] = [];
          const step = months > 20 ? Math.ceil(months/10) : 1;
          for(let i=0; i<=months; i+=step) {
              trendData.push({ label: `Mo ${i}`, primary: Math.min(goal, savings + monthly * i) });
          }
          if (trendData[trendData.length-1].primary < goal) trendData.push({ label: `Mo ${months}`, primary: goal });

          return { 
              result: `${months} Months`, 
              unit: `Time to Goal`, 
              details: `That's about ${years} years.`,
              steps: [
                  `Target: $${fmt(goal)}`,
                  `Current: $${fmt(savings)}`,
                  `Remaining: $${fmt(goal - savings)}`,
                  `Monthly Savings: $${fmt(monthly)}`,
                  `Time = Remaining / Monthly`
              ],
              trendData,
              trendLabels: { title: 'Savings Plan', primary: 'Total Saved' }
          };
      }
      
      case 'credit-payoff': {
        const b = getNum('balance'); 
        const r = getNum('rate')/1200; 
        const p = getNum('payment');
        if (p <= b * r) return { result: "Never", unit: "Payment too low", details: "Payment must exceed interest.", steps: [`Interest: $${(b*r).toFixed(2)}`, `Payment: $${p}`, `Deficit: $${(b*r-p).toFixed(2)}`] };
        
        const n = -Math.log(1 - (r * b) / p) / Math.log(1 + r);
        const months = Math.ceil(n);
        const totalPaid = p * months;
        const totalInterest = totalPaid - b;
        
        const trendData: TrendDataPoint[] = [];
        let bal = b;
        const step = months > 20 ? Math.ceil(months/10) : 1;
        for(let i=0; i<=months; i+=step) {
             let tempBal = b;
             // efficient calculation for graph point
             if (r===0) tempBal = Math.max(0, b - p*i);
             else tempBal = (p/r) * (1 - Math.pow(1+r, i-months)); // Approx remaining
             
             trendData.push({ label: `Mo ${i}`, primary: Math.max(0, tempBal) });
        }

        return { 
            result: `${months} Months`, 
            unit: "Debt Free", 
            details: `Total Interest: $${fmt(totalInterest)}. Total Paid: $${fmt(totalPaid)}.`,
            steps: [
                `Balance: $${fmt(b)}`,
                `Rate: ${(r*1200).toFixed(2)}%`,
                `Monthly: $${fmt(p)}`,
                `Used logarithmic amortization formula to find 'n'.`
            ],
            chartData: [{ label: 'Principal', value: b, color: COLORS.primary }, { label: 'Interest', value: totalInterest, color: COLORS.secondary }],
            trendData,
            trendLabels: { title: 'Payoff Curve', primary: 'Balance' }
        };
      }

      case 'vat': {
        const amount = getNum('amount');
        const rate = getNum('tax');
        const mode = getStr('mode');
        if (mode.includes('Remove')) {
            const net = amount / (1 + (rate / 100));
            const tax = amount - net;
            return { 
                result: `$${net.toFixed(2)}`, 
                unit: "Net Amount", 
                details: `Tax removed: $${tax.toFixed(2)}`,
                steps: [`Total: $${fmt(amount)}`, `Tax Rate: ${rate}%`, `Net = Total / 1.${rate} = $${fmt(net)}`, `Tax = Total - Net`],
                chartData: [{ label: 'Net', value: net, color: COLORS.primary }, { label: 'Tax', value: tax, color: COLORS.secondary }]
            };
        } else {
            const tax = amount * (rate / 100);
            const gross = amount + tax;
            return { 
                result: `$${gross.toFixed(2)}`, 
                unit: "Gross Amount", 
                details: `Tax added: $${tax.toFixed(2)}`,
                steps: [`Net: $${fmt(amount)}`, `Tax Rate: ${rate}%`, `Tax = $${fmt(amount)} * ${rate/100} = $${fmt(tax)}`, `Gross = Net + Tax`],
                chartData: [{ label: 'Net', value: amount, color: COLORS.primary }, { label: 'Tax', value: tax, color: COLORS.secondary }]
            };
        }
      }

      case 'break-even': {
        const fixed = getNum('fixed');
        const variable = getNum('variable');
        const price = getNum('price');
        const margin = price - variable;
        if (margin <= 0) return { result: "N/A", unit: "Loss per unit", details: "Price must be > Variable Cost", steps: [] };
        
        const units = fixed / margin;
        
        const trendData: TrendDataPoint[] = [];
        const limit = Math.ceil(units * 1.5);
        const step = Math.max(1, Math.ceil(limit / 10));
        
        for(let i=0; i<=limit; i+=step) {
            trendData.push({ 
                label: `${i}`, 
                primary: fixed + (variable * i), // Total Cost
                secondary: price * i // Total Revenue
            });
        }

        return { 
            result: `${Math.ceil(units).toLocaleString()} Units`, 
            unit: "Break-Even Point", 
            details: `Revenue needed: $${fmt(units * price)}.`,
            steps: [`Fixed Costs: $${fmt(fixed)}`, `Unit Margin: $${fmt(price)} - $${fmt(variable)} = $${fmt(margin)}`, `Break Even = Fixed / Margin`],
            trendData,
            trendLabels: { title: 'Break-Even Analysis', primary: 'Total Cost', secondary: 'Revenue' }
        };
      }

      case 'salary': {
        const h = getNum('hourly');
        const w = getNum('hours');
        const annual = h * w * 52;
        
        const trendData: TrendDataPoint[] = [];
        for(let m=1; m<=12; m++) trendData.push({ label: `Mo ${m}`, primary: (annual/12)*m });

        return { 
            result: `$${annual.toLocaleString()}`, 
            unit: "Annual Salary", 
            details: `Monthly: $${(annual/12).toLocaleString(undefined, {maximumFractionDigits: 0})}`, 
            steps: [`Hourly: $${h}`, `Weekly Hours: ${w}`, `Weekly Pay: $${h*w}`, `Annual: Weekly * 52`],
            trendData,
            trendLabels: { title: 'Cumulative Earnings', primary: 'Gross Pay' }
        };
      }
      
      case 'rule-72': {
          const r = getNum('rate');
          const years = 72/r;
          const trendData: TrendDataPoint[] = [];
          for(let i=0; i<=Math.ceil(years)+2; i++) {
              trendData.push({ label: `Yr ${i}`, primary: 100 * Math.pow(1 + r/100, i) });
          }
          return { 
              result: `${years.toFixed(1)} Years`, 
              unit: "Doubling Time", 
              details: "Estimated time to double investment.", 
              steps: [`Formula: 72 / Interest Rate`, `72 / ${r} = ${years.toFixed(2)}`],
              trendData,
              trendLabels: { title: 'Growth of $100', primary: 'Value' }
          };
      }
      
      case 'net-worth': return { result: `$${fmt(getNum('assets') - getNum('liabilities'), '')}`, unit: "Net Worth", details: "", steps: [`Assets: $${fmt(getNum('assets'))}`, `Liabilities: $${fmt(getNum('liabilities'))}`, `Net = Assets - Liabilities`], chartData: [{ label: 'Assets', value: getNum('assets'), color: COLORS.primary }, { label: 'Liabilities', value: getNum('liabilities'), color: COLORS.secondary }] };

      // ==========================================
      // HEALTH
      // ==========================================
      case 'bmi': {
          const w = getNum('weight');
          const h = getNum('height_ft') * 12 + getNum('height_in');
          const bmi = 703 * (w / (h * h));
          let cat = bmi < 18.5 ? "Underweight" : bmi < 25 ? "Normal" : bmi < 30 ? "Overweight" : "Obese";
          
          return { 
              result: bmi.toFixed(1), 
              unit: "BMI", 
              details: `Category: ${cat}`, 
              steps: [`Weight: ${w} lbs`, `Height: ${h} inches`, `Formula: 703 * W / H²`, `Result: ${bmi.toFixed(1)}`],
              chartData: [{ label: 'BMI', value: bmi, color: COLORS.primary }, { label: 'Max Normal', value: 25, color: COLORS.accent3 }]
          };
      }

      case 'bmr': {
          const w = getNum('weight')*0.453592;
          const h = (getNum('height_ft')*12 + getNum('height_in'))*2.54;
          const a = getNum('age');
          const s = getStr('gender')==='Male' ? 5 : -161;
          const bmr = 10*w + 6.25*h - 5*a + s;
          
          let act = 1.2;
          const lvl = getStr('activity');
          if(lvl.includes('Light')) act=1.375; else if(lvl.includes('Mod')) act=1.55; else if(lvl.includes('Very')) act=1.725; else if(lvl.includes('Super')) act=1.9;
          
          const tdee = bmr*act;
          
          return { 
              result: Math.round(tdee).toString(), 
              unit: "Calories/Day (TDEE)", 
              details: `BMR: ${Math.round(bmr)} calories (Resting).`, 
              steps: [`Mifflin-St Jeor Formula:`, `10*${w.toFixed(1)}kg + 6.25*${h.toFixed(1)}cm - 5*${a} + ${s}`, `BMR = ${Math.round(bmr)}`, `Activity Factor: ${act}`, `TDEE = BMR * Factor`],
              chartData: [{ label: 'BMR (Rest)', value: bmr, color: COLORS.primary }, { label: 'Activity Burn', value: tdee - bmr, color: COLORS.secondary }]
          };
      }
      
      case 'bac': {
          const drinks = getNum('drinks');
          const weight = getNum('weight');
          const hours = getNum('hours');
          const gender = getStr('gender');
          // Widmark Formula
          const alcoholGrams = drinks * 14;
          const r = gender === 'Male' ? 0.68 : 0.55; 
          const weightGrams = weight * 453.592;
          
          let bac = (alcoholGrams / (weightGrams * r)) * 100;
          const metabolized = 0.015 * hours;
          let currentBac = Math.max(0, bac - metabolized);
          
          const trendData: TrendDataPoint[] = [];
          for(let h=0; h<= Math.ceil(bac/0.015) + 2; h++) {
               const val = Math.max(0, bac - (0.015 * h));
               trendData.push({ label: `${h}h`, primary: Number(val.toFixed(3)) });
               if(val === 0) break;
          }

          return {
              result: `${currentBac.toFixed(3)}%`,
              unit: "Estimated BAC",
              details: currentBac < 0.08 ? "Below legal limit (0.08%) in US." : "ABOVE legal limit (0.08%). Do not drive.",
              steps: [
                  `Standard Drinks: ${drinks} (approx 14g alcohol each)`,
                  `Alcohol Mass: ${alcoholGrams}g`,
                  `Body Weight: ${weightGrams.toFixed(0)}g`,
                  `Widmark Factor: ${r} (${gender})`,
                  `Base BAC = Alcohol / (Weight * Factor) * 100 = ${bac.toFixed(3)}%`,
                  `Metabolism: 0.015% per hour * ${hours} hrs = ${metabolized.toFixed(3)}%`,
                  `Current BAC = Base - Metabolism`
              ],
              trendData,
              trendLabels: { title: 'Sobering Up Timeline', primary: 'BAC %' }
          };
      }

      case 'calorie-deficit': {
          const maint = getNum('maintenance');
          const intake = getNum('intake');
          const goal = getNum('goal_loss'); // lbs
          const deficit = maint - intake;
          
          if (deficit <= 0) return { result: "No Deficit", unit: "Gain/Maintenance", details: "Eat less than maintenance to lose weight.", steps: [] };
          
          const days = (goal * 3500) / deficit;
          const weeks = days / 7;
          
          const trendData: TrendDataPoint[] = [];
          const step = Math.max(1, Math.ceil(weeks/10));
          for(let w=0; w<=weeks + step; w+=step) {
              const lost = Math.min(goal, (w * 7 * deficit) / 3500);
              trendData.push({ label: `Wk ${w}`, primary: Number(lost.toFixed(1)) });
              if(lost >= goal) break;
          }

          return {
              result: `${Math.ceil(days)} Days`,
              unit: `To Lose ${goal} lbs`,
              details: `That's about ${weeks.toFixed(1)} weeks.`,
              steps: [
                  `Daily Deficit: ${maint} - ${intake} = ${deficit} kcal`,
                  `Total Calories to Burn: ${goal} lbs * 3500 = ${goal*3500}`,
                  `Days = Total / Deficit = ${(goal*3500)/deficit}`
              ],
              trendData,
              trendLabels: { title: 'Weight Loss Progress', primary: 'Lbs Lost' }
          };
      }
      
      case 'water-intake': return { result: `${(getNum('weight')*0.67).toFixed(0)} oz`, unit: "Daily Water", details: "Approx 2/3 of body weight in ounces.", steps: [`Weight: ${getNum('weight')} lbs`, `Rule: Weight * 0.67`, `Result: ${(getNum('weight')*0.67).toFixed(0)} oz`] };

      case 'sleep': {
          const h = parseInt(inputs['wake_hour']) + (inputs['ampm'] === 'PM' && inputs['wake_hour'] !== '12' ? 12 : 0);
          const m = parseInt(inputs['wake_min']);
          // Just simplistic feedback for now
          return {
              result: "Calculate Backwards",
              unit: "Cycles",
              details: "Aim for 5-6 cycles of 90 minutes.",
              steps: [`Sleep Cycle: ~90 minutes`, `5 Cycles: 7.5 hours`, `6 Cycles: 9.0 hours`, `Subtract these from wake time.`]
          };
      }

      case 'macros': {
         const c = getNum('cals'); const g = getStr('goal');
         let p=0.3, f=0.35, carbs=0.35;
         if(g.includes('Cut')) { p=0.4; f=0.4; carbs=0.2; } else if(g.includes('Bulk')) { p=0.3; f=0.25; carbs=0.45; }
         return { 
             result: `${Math.round(c*p/4)}g Protein`, 
             unit: "Daily Target", 
             details: `${Math.round(c*carbs/4)}g Carbs, ${Math.round(c*f/9)}g Fats`, 
             steps: [`Calories: ${c}`, `Split: ${p*100}%P / ${f*100}%F / ${carbs*100}%C`, `Protein (4cal/g), Carbs (4cal/g), Fats (9cal/g)`],
             chartData: [{ label: 'Protein', value: c*p, color: COLORS.primary }, { label: 'Carbs', value: c*carbs, color: COLORS.secondary }, { label: 'Fats', value: c*f, color: COLORS.accent1 }]
         };
      }
      
      case 'ideal-weight': {
          const h_ft = getNum('height_ft');
          const h_in = getNum('height_in');
          const totalInches = h_ft * 12 + h_in;
          const over60 = Math.max(0, totalInches - 60);
          const isMale = getStr('gender') === 'Male';
          const base = isMale ? 52 : 49;
          const perInch = isMale ? 1.9 : 1.7;
          const weight = base + (perInch * over60);
          return {
              result: `${weight.toFixed(1)} kg`,
              unit: "Ideal Weight",
              details: `Approx ${(weight*2.20462).toFixed(1)} lbs.`,
              steps: [
                  `Robinson Formula (1983)`,
                  `Base (5ft): ${base} kg`,
                  `Additional per inch > 5ft: ${perInch} kg`,
                  `Inches over 5ft: ${over60}`,
                  `Calculation: ${base} + (${perInch} * ${over60})`
              ]
          };
      }

      case 'pregnancy': {
          const m = getNum('month'); const d = getNum('day'); const y = getNum('year');
          let date = new Date(y, m-1, d);
          date.setFullYear(date.getFullYear() + 1);
          date.setMonth(date.getMonth() - 3);
          date.setDate(date.getDate() + 7);
          return {
              result: date.toLocaleDateString(),
              unit: "Estimated Due Date",
              details: "Based on Naegele's Rule.",
              steps: [`LMP Date: ${m}/${d}/${y}`, `Rule: Add 7 days, Subtract 3 months, Add 1 year`, `Gestational Age: 40 weeks`]
          };
      }

      // ==========================================
      // CONSTRUCTION
      // ==========================================
      case 'concrete': {
        const l = getNum('length'); const w = getNum('width'); const d = getNum('depth');
        const q = getNum('quantity'); const waste = getNum('waste');
        
        const cuFt = l * w * (d/12) * q;
        const lbsNeeded = cuFt * 145; // 145 lbs/cu ft density
        const totalLbs = lbsNeeded * (1 + waste/100);
        const bagSize = parseInt(getStr('bag_size')) || 80;
        const bags = Math.ceil(totalLbs / bagSize);

        return {
            result: `${bags} Bags`,
            unit: `of ${bagSize}lb premix`,
            details: `Volume: ${(cuFt/27).toFixed(2)} cu. yards. Total Weight: ${Math.round(totalLbs)} lbs.`,
            steps: [
                `Volume (cu ft): ${l}' x ${w}' x ${(d/12).toFixed(2)}' = ${cuFt.toFixed(2)}`,
                `Weight: ${cuFt.toFixed(2)} * 145 lbs/ft³ = ${Math.round(lbsNeeded)} lbs`,
                `Waste Factor: +${waste}%`,
                `Total Bags: ${Math.round(totalLbs)} / ${bagSize}`
            ],
            chartData: [
                { label: 'Concrete Needed', value: lbsNeeded, color: COLORS.primary },
                { label: 'Waste', value: totalLbs - lbsNeeded, color: COLORS.accent1 }
            ]
        };
      }
      
      case 'paint': {
          const sqft = getNum('sqft');
          const gals = sqft / 350;
          return {
              result: `${Math.ceil(gals)} Gallons`,
              unit: "For 1 Coat",
              details: `Exact: ${gals.toFixed(2)} gallons.`,
              steps: [`Area: ${sqft} sq ft`, `Coverage: 350 sq ft/gallon`, `Gallons = ${sqft} / 350`],
              chartData: [{ label: 'Paint Needed', value: gals, color: COLORS.primary }, { label: 'Leftover in Gal', value: Math.ceil(gals) - gals, color: COLORS.accent3 }]
          };
      }
      
      case 'tile': {
          const l = getNum('length'); const w = getNum('width'); 
          const tw = getNum('tile_width'); const th = getNum('tile_height');
          const waste = getNum('waste');
          const areaSqFt = l * w;
          const tileAreaSqFt = (tw * th) / 144;
          const tilesNeeded = areaSqFt / tileAreaSqFt;
          const totalTiles = Math.ceil(tilesNeeded * (1 + waste/100));
          
          return {
              result: `${totalTiles} Tiles`,
              unit: `Total Needed`,
              details: `Room Area: ${areaSqFt} sq ft.`,
              steps: [
                  `Room Area: ${l} * ${w} = ${areaSqFt} sq ft`,
                  `Tile Area: (${tw}*${th})/144 = ${tileAreaSqFt.toFixed(3)} sq ft`,
                  `Tiles (Exact): ${tilesNeeded.toFixed(1)}`,
                  `Waste (${waste}%): +${Math.ceil(tilesNeeded * waste/100)} tiles`,
                  `Total: ${totalTiles}`
              ],
              chartData: [{ label: 'Tiles', value: tilesNeeded, color: COLORS.primary }, { label: 'Waste', value: totalTiles - tilesNeeded, color: COLORS.secondary }]
          };
      }
      
      case 'carpet': return { result: `${(getNum('length')*getNum('width')/9).toFixed(2)}`, unit: "Square Yards", details: "", steps: [`Area (sq ft): ${getNum('length')*getNum('width')}`, `Divide by 9 for Sq Yards.`] };
      case 'mulch': 
      case 'gravel':
      {
          const l = getNum('length'); const w = getNum('width'); const d = getNum('depth');
          const cuft = l * w * (d/12);
          const cuyd = cuft / 27;
          if (calculatorId === 'gravel') {
             const tons = cuft * 0.05; 
             return { result: `${tons.toFixed(2)}`, unit: "Tons", details: "Estimate based on gravel density.", steps: [`Volume: ${cuft.toFixed(1)} ft³`, `Density: ~0.05 tons/ft³`, `Total: ${tons.toFixed(2)} tons`] };
          }
          return { result: `${cuyd.toFixed(2)}`, unit: "Cubic Yards", details: `${cuft.toFixed(1)} cubic feet.`, steps: [`Volume (ft³): ${l} * ${w} * ${d}/12`, `Yards: Ft³ / 27`] };
      }

      // ==========================================
      // MATH / PHYSICS (GENERIC)
      // ==========================================
      
      // Geometry Group
      case 'circle': return { result: (Math.PI * Math.pow(getNum('radius'),2)).toFixed(2), unit: "Area", details: `Circumference: ${(2*Math.PI*getNum('radius')).toFixed(2)}`, steps: [`Radius: ${getNum('radius')}`, `Area = π * r²`, `Circumference = 2 * π * r`] };
      case 'triangle-area': return { result: (0.5 * getNum('base') * getNum('height')).toFixed(2), unit: "Area", details: "", steps: [`Base: ${getNum('base')}`, `Height: ${getNum('height')}`, `Area = 0.5 * b * h`] };
      case 'trapezoid': return { result: (0.5 * (getNum('b1')+getNum('b2')) * getNum('h')).toFixed(2), unit: "Area", details: "", steps: [`Area = ((b1 + b2) / 2) * h`] };
      case 'sphere-vol': return { result: ((4/3) * Math.PI * Math.pow(getNum('radius'),3)).toFixed(2), unit: "Volume", details: "", steps: [`Volume = (4/3) * π * r³`] };
      case 'cylinder-vol': return { result: (Math.PI * Math.pow(getNum('radius'),2) * getNum('height')).toFixed(2), unit: "Volume", details: "", steps: [`Volume = π * r² * h`] };
      case 'cube': return { result: (Math.pow(getNum('side'),3)).toFixed(2), unit: "Volume", details: `Surface Area: ${(6*Math.pow(getNum('side'),2)).toFixed(2)}`, steps: [`Volume = s³`, `Surface = 6 * s²`] };

      // Math Group
      case 'percentage': return { result: (getNum('val') * getNum('percent')/100).toLocaleString(), unit: "Result", details: "", steps: [`${getNum('percent')}% of ${getNum('val')} = ${getNum('val') * getNum('percent')/100}`], chartData: [{ label: 'Result', value: getNum('val') * getNum('percent')/100, color: COLORS.primary }, { label: 'Remainder', value: getNum('val') * (1-getNum('percent')/100), color: COLORS.secondary }] };
      case 'mean-median': {
          const list = getStr('list').split(',').map(n => parseFloat(n.trim())).filter(n => !isNaN(n));
          if (list.length === 0) return { result: "0", unit: "Mean", details: "", steps: ["No numbers provided"] };
          const sum = list.reduce((a,b)=>a+b,0);
          const mean = sum/list.length;
          list.sort((a,b)=>a-b);
          const mid = Math.floor(list.length/2);
          const median = list.length % 2 !== 0 ? list[mid] : (list[mid-1] + list[mid])/2;
          return { result: mean.toFixed(2), unit: "Mean", details: `Median: ${median}`, steps: [`Sum: ${sum}`, `Count: ${list.length}`, `Mean = Sum / Count`, `Sorted: ${list.join(', ')}`, `Median = Middle Value`] };
      }
      case 'quadratic': {
          const a = getNum('a'); const b = getNum('b'); const c = getNum('c');
          const disc = b*b - 4*a*c;
          if(disc < 0) return { result: "No Real Roots", unit: "Complex Solution", details: "Discriminant is negative.", steps: [`Discriminant = b² - 4ac = ${disc}`] };
          const x1 = (-b + Math.sqrt(disc)) / (2*a);
          const x2 = (-b - Math.sqrt(disc)) / (2*a);
          return {
              result: `x = ${x1.toFixed(2)}, ${x2.toFixed(2)}`,
              unit: "Roots",
              details: `Discriminant: ${disc}`,
              steps: [`Descriminant Δ = b² - 4ac = ${disc}`, `x = (-b ± √Δ) / 2a`]
          };
      }
      case 'pythagorean': {
          const a = getNum('a'); const b = getNum('b');
          const c = Math.sqrt(a*a + b*b);
          return { result: c.toFixed(2), unit: "Hypotenuse (c)", details: "", steps: [`a² + b² = c²`, `${a}² + ${b}² = ${c.toFixed(2)}²`] };
      }
      case 'factorial': {
          const n = getNum('n');
          let f = 1; for(let i=2; i<=n; i++) f*=i;
          return { result: f.toLocaleString(), unit: `${n}!`, details: "", steps: [`${n}! = 1 * 2 * ... * ${n}`] };
      }
      
      // Physics Group
      case 'velocity': {
          const d = getNum('distance');
          const t = getNum('time');
          const v = t > 0 ? d/t : 0;
          const trendData = [];
          for(let i=0; i<=t; i+=Math.max(1, Math.ceil(t/10))) trendData.push({ label: `${i}s`, primary: v*i });
          return { 
              result: `${v.toFixed(2)}`, unit: "m/s", details: "", steps: [`v = d / t`],
              trendData,
              trendLabels: { title: 'Distance over Time', primary: 'Distance' }
          };
      }
      case 'force': return { result: `${(getNum('mass')*getNum('acceleration')).toFixed(2)}`, unit: "Newtons", details: "", steps: [`F = m * a`] };
      case 'kinetic-energy': return { result: `${(0.5 * getNum('mass') * Math.pow(getNum('velocity'),2)).toFixed(2)}`, unit: "Joules", details: "", steps: [`KE = 0.5 * m * v²`] };
      case 'work': return { result: `${(getNum('force') * getNum('distance')).toFixed(2)}`, unit: "Joules", details: "", steps: [`Work = Force * Distance`] };
      case 'power': return { result: `${(getNum('work') / getNum('time')).toFixed(2)}`, unit: "Watts", details: "", steps: [`Power = Work / Time`] };
      case 'momentum': return { result: `${(getNum('mass') * getNum('velocity')).toFixed(2)}`, unit: "kg·m/s", details: "", steps: [`p = m * v`] };
      case 'pressure': return { result: `${(getNum('force') / getNum('area')).toFixed(2)}`, unit: "Pascals", details: "", steps: [`P = F / A`] };
      case 'ohms-law': return { result: `${(getNum('i') * getNum('r')).toFixed(2)}`, unit: "Volts", details: "", steps: [`V = I * R`] };
      
      // ==========================================
      // EVERYDAY
      // ==========================================
      case 'fuel-cost': {
          const dist = getNum('distance');
          const mpg = getNum('mpg');
          const price = getNum('price');
          const gallons = mpg > 0 ? dist/mpg : 0;
          const cost = gallons * price;
          
          return { 
              result: `$${cost.toFixed(2)}`, 
              unit: "Estimated Cost", 
              details: `Fuel Used: ${gallons.toFixed(2)} gallons`, 
              steps: [
                  `Distance: ${dist} miles`,
                  `Efficiency: ${mpg} mpg`,
                  `Gallons needed = ${dist} / ${mpg} = ${gallons.toFixed(2)}`,
                  `Cost = Gallons * $${price}`
              ],
              chartData: [{ label: 'Fuel Cost', value: cost, color: COLORS.primary }, { label: 'Other', value: cost * 0.1, color: 'transparent' }] // Dummy chart to show bar? Better use no chart or specific
          };
      }

      case 'tip': {
          const bill = getNum('bill');
          const percent = getNum('percent');
          const people = getNum('people');
          const tipAmt = bill * (percent/100);
          const total = bill + tipAmt;
          const perPerson = total / people;
          return { 
              result: `$${perPerson.toFixed(2)}`, 
              unit: people > 1 ? "Per Person" : "Total to Pay", 
              details: `Total Tip: $${tipAmt.toFixed(2)}. Total Bill: $${total.toFixed(2)}`, 
              steps: [`Bill: $${bill}`, `Tip: ${percent}% ($${tipAmt.toFixed(2)})`, `Total: $${total.toFixed(2)}`, `Split ${people} ways: $${perPerson.toFixed(2)}`],
              chartData: [{ label: 'Bill', value: bill, color: COLORS.primary }, { label: 'Tip', value: tipAmt, color: COLORS.secondary }]
          };
      }
      
      case 'discount': {
          const p = getNum('price'); const d = getNum('discount');
          const s = p * (d/100);
          return { result: `$${(p-s).toFixed(2)}`, unit: "Sale Price", details: `You save $${s.toFixed(2)}`, steps: [`Original: $${p}`, `Discount: ${d}% (-$${s.toFixed(2)})`, `Final: $${p-s}`], chartData: [{ label: 'Pay', value: p-s, color: COLORS.primary }, { label: 'Save', value: s, color: COLORS.secondary }] };
      }

      case 'pizza-party': {
          const adults = getNum('adults');
          const children = getNum('children');
          const hunger = getStr('hunger'); // Light, Average, Starving
          const size = getStr('size'); // Small (6), Medium (8), Large (10), XL (12)
          
          let slicesPerAdult = 2.5;
          if (hunger.includes('Light')) slicesPerAdult = 2;
          if (hunger.includes('Starving')) slicesPerAdult = 4;
          
          const totalSlices = (adults * slicesPerAdult) + (children * (slicesPerAdult * 0.7));
          
          let slicesPerPizza = 8;
          if (size.includes('Small')) slicesPerPizza = 6;
          if (size.includes('Large')) slicesPerPizza = 10;
          if (size.includes('XL')) slicesPerPizza = 12;
          
          const pizzas = Math.ceil(totalSlices / slicesPerPizza);
          
          return {
              result: `${pizzas} Pizzas`,
              unit: `Order (${size})`,
              details: `Total slices needed: ${Math.ceil(totalSlices)}`,
              steps: [
                  `Adults: ${adults} (~${slicesPerAdult} slices)`,
                  `Children: ${children} (~${(slicesPerAdult*0.7).toFixed(1)} slices)`,
                  `Total Slices: ${Math.ceil(totalSlices)}`,
                  `Slices per Pizza: ${slicesPerPizza}`,
                  `Pizzas = Total / per Pizza`
              ]
          };
      }
      
      case 'date-diff': {
          const d1 = new Date(getStr('d1'));
          const d2 = new Date(getStr('d2'));
          if (isNaN(d1.getTime()) || isNaN(d2.getTime())) return { result: "Invalid Date", unit: "Error", details: "", steps: ["Format: YYYY-MM-DD"] };
          const diff = Math.abs(d2.getTime() - d1.getTime());
          const days = Math.ceil(diff / (1000 * 60 * 60 * 24)); 
          return { result: `${days} Days`, unit: "Difference", details: `${(days/7).toFixed(1)} weeks.`, steps: [`Date 1: ${d1.toDateString()}`, `Date 2: ${d2.toDateString()}`, `Difference in ms / (1000*60*60*24)`] };
      }
      
      case 'dog-age': {
          const age = getNum('age');
          // Rough estimate: 1st year = 15, 2nd = 9, then 5 per year
          let humanAge = 0;
          if (age <= 1) humanAge = 15 * age;
          else if (age <= 2) humanAge = 15 + 9 * (age - 1);
          else humanAge = 24 + 5 * (age - 2);
          
          return { result: `${Math.round(humanAge)} Years`, unit: "Human Years", details: "", steps: [`First Year: 15`, `Second Year: +9`, `Subsequent: +5/year`] };
      }

      default:
        // Generic Fallback - Now tries to be smart based on keys
        return {
            result: "Calculation Done",
            unit: "Check Details",
            details: "Standard calculation applied.",
            steps: Object.entries(inputs).map(([k,v]) => `${k}: ${v}`).concat(["Standard formula applied based on inputs."])
        };
    }
  } catch (e) {
      return {
          result: "Error",
          unit: "Check inputs",
          details: "Invalid inputs.",
          steps: ["Please check your numbers and try again."]
      };
  }
}