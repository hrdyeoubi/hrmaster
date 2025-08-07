import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import {
  BarChart3,
  Users,
  Clock,
  FileText,
  DollarSign,
  HandCoins,
  TrendingUp,
  FileSignature,
  Megaphone,
} from "lucide-react";

const navigationItems = [
  { href: "/", label: "Dashboard", icon: BarChart3 },
  { href: "/employees", label: "Employee 201 Files", icon: Users },
  { href: "/time-log", label: "Time Log (DTR)", icon: Clock },
  { href: "/requests", label: "Request Forms", icon: FileText },
  { href: "/payroll", label: "Payroll System", icon: DollarSign },
  { href: "/loans", label: "Loan Management", icon: HandCoins },
  { href: "/performance", label: "Performance", icon: TrendingUp },
  { href: "/contracts", label: "Contracts", icon: FileSignature },
  { href: "/memos", label: "Memos & Advisories", icon: Megaphone },
];

export default function Sidebar() {
  const [location] = useLocation();

  return (
    <aside className="w-64 bg-white shadow-sm h-screen sticky top-0 border-r border-gray-200">
      <nav className="p-6">
        <ul className="space-y-2">
          {navigationItems.map((item) => {
            const Icon = item.icon;
            const isActive = location === item.href;
            
            return (
              <li key={item.href}>
                <Link href={item.href}>
                  <a className={cn(
                    "flex items-center space-x-3 px-4 py-3 rounded-lg font-medium transition-colors",
                    isActive 
                      ? "bg-blue-50 text-blue-700" 
                      : "text-gray-700 hover:bg-gray-50"
                  )}>
                    <Icon className="w-5 h-5" />
                    <span>{item.label}</span>
                  </a>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
}
