import { StatCard } from "@/components/admin/StatCard";
import { Users, UserCheck, ShoppingCart, DollarSign } from "lucide-react";

export default function AdminDashboard() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
          Dashboard Overview
        </h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">
          Welcome back! Here&apos;s what&apos;s happening with your platform today.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Pengunjung"
          value="45,231"
          icon={Users}
          trend="12.5%"
          trendUp={true}
        />
        <StatCard
          title="Pengunjung Aktif"
          value="1,204"
          icon={UserCheck}
          trend="4.1%"
          trendUp={true}
        />
        <StatCard
          title="Total Pesanan"
          value="3,842"
          icon={ShoppingCart}
          trend="2.4%"
          trendUp={false}
        />
        <StatCard
          title="Total Pendapatan"
          value="Rp 128.5M"
          icon={DollarSign}
          trend="18.2%"
          trendUp={true}
        />
      </div>

      {/* Recent Orders Table */}
      <div className="bg-white dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-xl overflow-hidden shadow-sm transition-colors duration-300">
        <div className="px-6 py-5 border-b border-gray-200 dark:border-gray-800">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Pesanan Terbaru</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 dark:bg-gray-900/50 text-gray-500 dark:text-gray-400 text-sm">
                <th className="px-6 py-4 font-medium">ID Pesanan</th>
                <th className="px-6 py-4 font-medium">Pelanggan</th>
                <th className="px-6 py-4 font-medium">Layanan</th>
                <th className="px-6 py-4 font-medium">Status</th>
                <th className="px-6 py-4 font-medium">Tanggal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-800 text-gray-700 dark:text-gray-300 text-sm">
              <tr className="hover:bg-gray-50 dark:hover:bg-gray-900/50 transition-colors">
                <td className="px-6 py-4 font-medium text-gray-900 dark:text-white">#ORD-001</td>
                <td className="px-6 py-4">Budi Santoso</td>
                <td className="px-6 py-4">Digital Cleanup</td>
                <td className="px-6 py-4">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400">
                    Selesai
                  </span>
                </td>
                <td className="px-6 py-4 text-gray-500 dark:text-gray-400">09 Jun 2026</td>
              </tr>
              <tr className="hover:bg-gray-50 dark:hover:bg-gray-900/50 transition-colors">
                <td className="px-6 py-4 font-medium text-gray-900 dark:text-white">#ORD-002</td>
                <td className="px-6 py-4">Siti Aminah</td>
                <td className="px-6 py-4">Workspace Setup</td>
                <td className="px-6 py-4">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400">
                    Proses
                  </span>
                </td>
                <td className="px-6 py-4 text-gray-500 dark:text-gray-400">08 Jun 2026</td>
              </tr>
              <tr className="hover:bg-gray-50 dark:hover:bg-gray-900/50 transition-colors">
                <td className="px-6 py-4 font-medium text-gray-900 dark:text-white">#ORD-003</td>
                <td className="px-6 py-4">Andi Wijaya</td>
                <td className="px-6 py-4">Cloud Management</td>
                <td className="px-6 py-4">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400">
                    Menunggu
                  </span>
                </td>
                <td className="px-6 py-4 text-gray-500 dark:text-gray-400">08 Jun 2026</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
