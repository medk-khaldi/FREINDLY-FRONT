import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { useTheme } from '../../contexts/ThemeContext';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8'];

const InventoryChart = ({ stocks, products }) => {
    const { isDark } = useTheme();

    const textColor = isDark ? '#94A3B8' : '#64748B';
    const gridColor = isDark ? '#334155' : '#E2E8F0';
    const tooltipBg = isDark ? '#1E293B' : '#FFFFFF';
    const tooltipBorder = isDark ? '#334155' : '#F1F5F9';
    // Aggregating stock quantity per product
    const productStockData = stocks.reduce((acc, stock) => {
        const productName = stock.produit?.nom || "Inconnu";
        const existing = acc.find(item => item.name === productName);
        if (existing) {
            existing.value += stock.quantite;
        } else {
            acc.push({ name: productName, value: stock.quantite });
        }
        return acc;
    }, []).sort((a, b) => b.value - a.value).slice(0, 10); // Top 10 products

    // Aggregating products per category (assuming category is available in product)
    // Note: Adjust if category structure is different
    const categoryData = products.reduce((acc, product) => {
        const catName = product.categorie?.nom || "Autre";
        const existing = acc.find(item => item.name === catName);
        if (existing) {
            existing.value += 1;
        } else {
            acc.push({ name: catName, value: 1 });
        }
        return acc;
    }, []);

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8 transition-colors">
            {/* Stocks per Product Bar Chart */}
            <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-soft dark:shadow-soft-dark border border-gray-100 dark:border-slate-700 transition-colors">
                <h3 className="text-lg font-bold text-gray-800 dark:text-slate-100 mb-4 transition-colors">Top 10 Produits en Stock</h3>
                <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                            data={productStockData}
                            margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                        >
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
                            <XAxis 
                              dataKey="name" 
                              tick={{ fill: textColor, fontSize: 11 }} 
                              axisLine={false} 
                              tickLine={false}
                            />
                            <YAxis 
                              tick={{ fill: textColor, fontSize: 11 }} 
                              axisLine={false} 
                              tickLine={false}
                            />
                            <RechartsTooltip 
                              contentStyle={{ backgroundColor: tooltipBg, borderColor: tooltipBorder, borderRadius: '12px', color: textColor }}
                              itemStyle={{ color: isDark ? '#F1F5F9' : '#1E293B' }}
                            />
                            <Legend wrapperStyle={{ paddingTop: '10px' }} />
                            <Bar dataKey="value" name="Quantité" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Products per Category Pie Chart */}
            <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-soft dark:shadow-soft-dark border border-gray-100 dark:border-slate-700 transition-colors">
                <h3 className="text-lg font-bold text-gray-800 dark:text-slate-100 mb-4 transition-colors">Répartition par Catégorie</h3>
                <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Pie
                                data={categoryData}
                                cx="50%"
                                cy="50%"
                                labelLine={false}
                                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                                outerRadius={80}
                                innerRadius={50}
                                paddingAngle={5}
                                fill="#8884d8"
                                stroke={isDark ? '#1E293B' : '#FFFFFF'}
                                strokeWidth={2}
                                dataKey="value"
                            >
                                {categoryData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                ))}
                            </Pie>
                            <RechartsTooltip 
                              contentStyle={{ backgroundColor: tooltipBg, borderColor: tooltipBorder, borderRadius: '12px' }}
                            />
                        </PieChart>
                    </ResponsiveContainer>
                </div>
            </div>
        </div>
    );
};

export default InventoryChart;
