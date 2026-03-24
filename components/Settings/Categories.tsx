import { T2125_CATEGORIES } from '@/lib/settings';

export default function Categories() {
  const categories = T2125_CATEGORIES;

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">T2125 Categories (CRA Official)</h2>
      <p className="text-sm text-dark-muted">
        These are the official T2125 tax form categories from the Canada Revenue Agency. 
        You can use these when categorizing business expenses.
      </p>

      <div className="bg-dark-card rounded-xl p-6 border border-dark-border overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-dark-muted border-b border-dark-border">
              <th className="pb-3">Line Number</th>
              <th className="pb-3">Category</th>
              <th className="pb-3">Description</th>
            </tr>
          </thead>
          <tbody>
            {categories.map((category, index) => (
              <tr 
                key={category.line} 
                className={`border-b border-dark-border/50 hover:bg-dark-bg transition-colors ${
                  index % 2 === 0 ? 'bg-dark-card/50' : ''
                }`}
              >
                <td className="py-3 font-mono text-blue-400">
                  {category.line}
                </td>
                <td className="py-3 font-medium">
                  {category.category}
                </td>
                <td className="py-3 text-dark-muted">
                  {category.category.includes('Motor vehicle') && 'Expenses related to business vehicles'}
                  {category.category.includes('Travel') && 'Business travel expenses'}
                  {category.category.includes('Meals and entertainment') && 'Meals and entertainment expenses'}
                  {category.category.includes('Professional fees') && 'Accountant, lawyer, and other professional fees'}
                  {category.category.includes('Office expenses') && 'Office supplies, furniture, and equipment'}
                  {category.category.includes('Supplies') && 'Business supplies and materials'}
                  {category.category.includes('Maintenance and repairs') && 'Repairs and maintenance costs'}
                  {category.category.includes('Fuel') && 'Vehicle fuel expenses'}
                  {category.category.includes('Parking') && 'Business parking fees'}
                  {category.category.includes('CCA') && 'Capital Cost Allowance for capital assets'}
                  {category.category.includes('Advertising') && 'Advertising and marketing expenses'}
                  {category.category.includes('Bad debts') && 'Uncollected business debts'}
                  {category.category.includes('Insurance') && 'Business insurance premiums'}
                  {category.category.includes('Interest') && 'Business interest charges'}
                  {category.category.includes('Business tax') && 'Business taxes, fees, and licenses'}
                  {category.category.includes('Delivery') && 'Delivery and freight expenses'}
                  {category.category.includes('Rent') && 'Business rent payments'}
                  {category.category.includes('Wages') && 'Employee wages and salaries'}
                  {category.category.includes('Utilities') && 'Telephone, internet, and other utilities'}
                  {category.category.includes('Other expenses') && 'Other legitimate business expenses'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="bg-blue-600/10 border border-blue-600/30 rounded-lg p-4">
        <div className="flex items-start gap-2">
          <span className="text-blue-400">💡</span>
          <div>
            <h3 className="text-blue-400 font-medium mb-1">Tax Tip</h3>
            <p className="text-sm text-blue-300">
              Always keep detailed receipts for all business expenses. When in doubt about categorization,
              consult with a tax professional or reference the CRA T2125 guide for specific expenses.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
