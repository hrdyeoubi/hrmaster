import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Calculator, Printer } from "lucide-react";

interface PayrollOverviewProps {
  compact?: boolean;
}

export default function PayrollOverview({ compact }: PayrollOverviewProps) {
  const currentPayPeriod = {
    start: "December 1, 2024",
    end: "December 15, 2024",
    totalGrossPay: "₱2,847,500",
  };

  const samplePayslip = {
    basicSalary: "₱25,000.00",
    overtimePay: "₱1,250.00",
    holidayPay: "₱500.00",
    sssDeduction: "-₱1,125.00",
    philhealthDeduction: "-₱437.50",
    pagibigDeduction: "-₱200.00",
    taxDeduction: "-₱2,847.50",
    loanDeduction: "-₱2,000.00",
    netPay: "₱20,140.00",
  };

  return (
    <Card className="border border-gray-200">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold text-gray-900">
            {compact ? "Payroll Overview" : "Payroll System"}
          </CardTitle>
          {!compact && (
            <Button className="bg-green-600 text-white hover:bg-green-700">
              <Calculator className="w-4 h-4 mr-2" />
              Generate Payroll
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-medium text-blue-900">Current Pay Period</h4>
                <p className="text-sm text-blue-700">
                  {currentPayPeriod.start} - {currentPayPeriod.end}
                </p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold text-blue-900">{currentPayPeriod.totalGrossPay}</p>
                <p className="text-sm text-blue-700">Total Gross Pay</p>
              </div>
            </div>
          </div>

          {!compact && (
            <div className="border border-gray-200 rounded-lg p-4">
              <div className="flex items-center justify-between mb-4">
                <h4 className="font-medium text-gray-900">Sample Payslip Preview</h4>
                <Button variant="ghost" size="sm" className="text-blue-600 hover:text-blue-700">
                  <Printer className="w-4 h-4 mr-1" />
                  Print
                </Button>
              </div>
              
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Basic Salary:</span>
                  <span className="font-medium">{samplePayslip.basicSalary}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Overtime Pay:</span>
                  <span className="font-medium">{samplePayslip.overtimePay}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Holiday Pay:</span>
                  <span className="font-medium">{samplePayslip.holidayPay}</span>
                </div>
                <hr className="my-2" />
                <div className="flex justify-between">
                  <span className="text-gray-600">SSS:</span>
                  <span className="text-red-600">{samplePayslip.sssDeduction}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">PhilHealth:</span>
                  <span className="text-red-600">{samplePayslip.philhealthDeduction}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Pag-IBIG:</span>
                  <span className="text-red-600">{samplePayslip.pagibigDeduction}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Tax:</span>
                  <span className="text-red-600">{samplePayslip.taxDeduction}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Loan Deduction:</span>
                  <span className="text-red-600">{samplePayslip.loanDeduction}</span>
                </div>
                <hr className="my-2" />
                <div className="flex justify-between font-bold text-lg">
                  <span>Net Pay:</span>
                  <span className="text-green-600">{samplePayslip.netPay}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
