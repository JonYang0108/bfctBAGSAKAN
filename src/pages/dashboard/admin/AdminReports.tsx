import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import DashboardLayout from "@/components/DashboardLayout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { BarChart3, TrendingUp, CreditCard, Store, Download, FileText, Table as TableIcon } from "lucide-react";
import type { Tables } from "@/integrations/supabase/types";
import * as XLSX from "xlsx";

type Payment = Tables<"payments">;
type Profile = Tables<"profiles">;
type Stall = Tables<"stalls">;

const AdminReports = () => {
  const { toast } = useToast();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [vendors, setVendors] = useState<Profile[]>([]);
  const [stalls, setStalls] = useState<Stall[]>([]);
  const [loading, setLoading] = useState(true);
  const [reportType, setReportType] = useState("payments");
  const [periodFilter, setPeriodFilter] = useState("all");

  const fetchData = async () => {
    setLoading(true);
    const [paymentsRes, vendorsRes, stallsRes] = await Promise.all([
      supabase.from("payments").select("*").order("payment_date", { ascending: false }),
      supabase.from("profiles").select("*"),
      supabase.from("stalls").select("*"),
    ]);
    setPayments(paymentsRes.data || []);
    setVendors(vendorsRes.data || []);
    setStalls(stallsRes.data || []);
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const vendorMap = Object.fromEntries(vendors.map(v => [v.user_id, v]));
  const stallMap = Object.fromEntries(stalls.map(s => [s.id, s]));

  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  const filteredPayments = payments.filter(p => {
    if (periodFilter === "all") return true;
    if (periodFilter === "month") {
      return p.period_month === currentMonth && p.period_year === currentYear;
    }
    if (periodFilter === "year") {
      return p.period_year === currentYear;
    }
    return true;
  });

  const totalCollected = filteredPayments.filter(p => p.status === "paid").reduce((s, p) => s + Number(p.amount), 0);
  const totalPending = filteredPayments.filter(p => p.status === "pending").reduce((s, p) => s + Number(p.amount), 0);
  const totalOverdue = filteredPayments.filter(p => p.status === "overdue").reduce((s, p) => s + Number(p.amount), 0);

  const occupancyRate = stalls.length > 0 ? ((stalls.filter(s => s.status === "occupied").length / stalls.length) * 100).toFixed(1) : "0";

  const exportToExcel = () => {
    let data: any[] = [];
    let filename = "";

    if (reportType === "payments") {
      data = filteredPayments.map(p => ({
        "Vendor": vendorMap[p.vendor_id]?.full_name || "Unknown",
        "Stall": stallMap[p.stall_id]?.stall_number || "—",
        "Amount": Number(p.amount),
        "Period": `${p.period_month}/${p.period_year}`,
        "Status": p.status,
        "Payment Date": new Date(p.payment_date).toLocaleDateString(),
        "Receipt #": p.receipt_number || "—",
        "Notes": p.notes || "—",
      }));
      filename = `payments_report_${new Date().toISOString().split("T")[0]}.xlsx`;
    } else if (reportType === "vendors") {
      data = vendors.map(v => ({
        "Name": v.full_name,
        "Email": v.email,
        "Phone": v.phone || "—",
        "Business": v.business_name || "—",
        "Address": v.address || "—",
        "Registered": new Date(v.created_at).toLocaleDateString(),
      }));
      filename = `vendors_report_${new Date().toISOString().split("T")[0]}.xlsx`;
    } else if (reportType === "stalls") {
      data = stalls.map(s => ({
        "Stall Number": s.stall_number,
        "Location": s.location || "—",
        "Size": s.size || "—",
        "Monthly Rent": Number(s.monthly_rent),
        "Status": s.status,
        "Assigned Vendor": s.vendor_id ? (vendorMap[s.vendor_id]?.full_name || "—") : "—",
      }));
      filename = `stalls_report_${new Date().toISOString().split("T")[0]}.xlsx`;
    }

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Report");
    XLSX.writeFile(wb, filename);
    toast({ title: "Export successful", description: `File saved as ${filename}` });
  };

  const exportToPDF = () => {
    const printContent = document.getElementById("report-content");
    if (!printContent) return;

    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      toast({ title: "Error", description: "Please allow popups to export PDF", variant: "destructive" });
      return;
    }

    const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
    
    let tableRows = "";
    if (reportType === "payments") {
      tableRows = filteredPayments.map(p => `
        <tr>
          <td>${vendorMap[p.vendor_id]?.full_name || "Unknown"}</td>
          <td>${stallMap[p.stall_id]?.stall_number || "—"}</td>
          <td>₱${Number(p.amount).toLocaleString()}</td>
          <td>${months[p.period_month - 1]} ${p.period_year}</td>
          <td>${p.status}</td>
          <td>${new Date(p.payment_date).toLocaleDateString()}</td>
        </tr>
      `).join("");
    } else if (reportType === "vendors") {
      tableRows = vendors.map(v => `
        <tr>
          <td>${v.full_name}</td>
          <td>${v.email}</td>
          <td>${v.phone || "—"}</td>
          <td>${v.business_name || "—"}</td>
          <td>${new Date(v.created_at).toLocaleDateString()}</td>
        </tr>
      `).join("");
    } else if (reportType === "stalls") {
      tableRows = stalls.map(s => `
        <tr>
          <td>${s.stall_number}</td>
          <td>${s.location || "—"}</td>
          <td>${s.size || "—"}</td>
          <td>₱${Number(s.monthly_rent).toLocaleString()}</td>
          <td>${s.status}</td>
        </tr>
      `).join("");
    }

    const headers = {
      payments: "<th>Vendor</th><th>Stall</th><th>Amount</th><th>Period</th><th>Status</th><th>Date</th>",
      vendors: "<th>Name</th><th>Email</th><th>Phone</th><th>Business</th><th>Registered</th>",
      stalls: "<th>Stall #</th><th>Location</th><th>Size</th><th>Rent</th><th>Status</th>",
    };

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>BFCT Bagsakan Report</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; }
            h1 { color: #059669; margin-bottom: 5px; }
            h2 { color: #64748b; font-size: 16px; margin-bottom: 20px; }
            .stats { display: flex; gap: 20px; margin-bottom: 20px; }
            .stat { background: #f3f4f6; padding: 15px; border-radius: 8px; flex: 1; }
            .stat-value { font-size: 24px; font-weight: bold; color: #059669; }
            .stat-label { font-size: 12px; color: #64748b; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th, td { border: 1px solid #e5e7eb; padding: 8px; text-align: left; font-size: 12px; }
            th { background: #059669; color: white; }
            tr:nth-child(even) { background: #f9fafb; }
            .footer { margin-top: 30px; text-align: center; color: #64748b; font-size: 12px; }
          </style>
        </head>
        <body>
          <h1>BFCT Bagsakan Hub</h1>
          <h2>${reportType.charAt(0).toUpperCase() + reportType.slice(1)} Report - ${new Date().toLocaleDateString()}</h2>
          ${reportType === "payments" ? `
          <div class="stats">
            <div class="stat">
              <div class="stat-value">₱${totalCollected.toLocaleString()}</div>
              <div class="stat-label">Total Collected</div>
            </div>
            <div class="stat">
              <div class="stat-value">₱${totalPending.toLocaleString()}</div>
              <div class="stat-label">Pending</div>
            </div>
            <div class="stat">
              <div class="stat-value">₱${totalOverdue.toLocaleString()}</div>
              <div class="stat-label">Overdue</div>
            </div>
          </div>
          ` : ""}
          <table>
            <thead><tr>${headers[reportType as keyof typeof headers]}</tr></thead>
            <tbody>${tableRows}</tbody>
          </table>
          <div class="footer">
            <p>Generated on ${new Date().toLocaleString()} | BFCT Bagsakan Management System</p>
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.print();
    toast({ title: "PDF export ready", description: "Use the print dialog to save as PDF" });
  };

  const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-foreground">Reports & Analytics</h1>
            <p className="text-sm text-muted-foreground">Generate and export reports</p>
          </div>
          <div className="flex gap-2">
            <Button onClick={exportToExcel} className="gap-2 bg-green-600 hover:bg-green-700">
              <TableIcon className="h-4 w-4" /> Export Excel
            </Button>
            <Button onClick={exportToPDF} variant="outline" className="gap-2">
              <FileText className="h-4 w-4" /> Export PDF
            </Button>
          </div>
        </div>

        {reportType === "payments" && (
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <Card className="p-4 shadow-card flex items-center gap-3">
              <TrendingUp className="h-5 w-5 text-primary" />
              <div>
                <p className="text-xl font-bold font-display text-foreground">₱{totalCollected.toLocaleString()}</p>
                <p className="text-xs text-muted-foreground">Collected</p>
              </div>
            </Card>
            <Card className="p-4 shadow-card flex items-center gap-3">
              <CreditCard className="h-5 w-5 text-secondary" />
              <div>
                <p className="text-xl font-bold font-display text-foreground">₱{totalPending.toLocaleString()}</p>
                <p className="text-xs text-muted-foreground">Pending</p>
              </div>
            </Card>
            <Card className="p-4 shadow-card flex items-center gap-3">
              <BarChart3 className="h-5 w-5 text-destructive" />
              <div>
                <p className="text-xl font-bold font-display text-foreground">₱{totalOverdue.toLocaleString()}</p>
                <p className="text-xs text-muted-foreground">Overdue</p>
              </div>
            </Card>
            <Card className="p-4 shadow-card flex items-center gap-3">
              <Store className="h-5 w-5 text-primary" />
              <div>
                <p className="text-xl font-bold font-display text-foreground">{occupancyRate}%</p>
                <p className="text-xs text-muted-foreground">Occupancy</p>
              </div>
            </Card>
          </div>
        )}

        <Card className="p-4 shadow-card space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <Select value={reportType} onValueChange={setReportType}>
              <SelectTrigger className="w-full sm:w-48">
                <SelectValue placeholder="Report Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="payments">Payment Report</SelectItem>
                <SelectItem value="vendors">Vendor Report</SelectItem>
                <SelectItem value="stalls">Stall Report</SelectItem>
              </SelectContent>
            </Select>

            {reportType === "payments" && (
              <Select value={periodFilter} onValueChange={setPeriodFilter}>
                <SelectTrigger className="w-full sm:w-48">
                  <SelectValue placeholder="Period" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Time</SelectItem>
                  <SelectItem value="month">This Month</SelectItem>
                  <SelectItem value="year">This Year</SelectItem>
                </SelectContent>
              </Select>
            )}
          </div>

          <div id="report-content">
            {loading ? (
              <div className="space-y-3">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
            ) : (
              <div className="overflow-auto">
                <Table>
                  {reportType === "payments" && (
                    <>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Vendor</TableHead>
                          <TableHead>Stall</TableHead>
                          <TableHead>Amount</TableHead>
                          <TableHead>Period</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Date</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredPayments.map(p => (
                          <TableRow key={p.id}>
                            <TableCell className="font-medium">{vendorMap[p.vendor_id]?.full_name || "Unknown"}</TableCell>
                            <TableCell>{stallMap[p.stall_id]?.stall_number || "—"}</TableCell>
                            <TableCell>₱{Number(p.amount).toLocaleString()}</TableCell>
                            <TableCell>{months[p.period_month - 1]} {p.period_year}</TableCell>
                            <TableCell>
                              <Badge variant="outline" className={
                                p.status === "paid" ? "bg-primary/10 text-primary" : 
                                p.status === "overdue" ? "bg-destructive/10 text-destructive" : 
                                "bg-secondary/10 text-secondary"
                              }>{p.status}</Badge>
                            </TableCell>
                            <TableCell>{new Date(p.payment_date).toLocaleDateString()}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </>
                  )}

                  {reportType === "vendors" && (
                    <>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Name</TableHead>
                          <TableHead>Email</TableHead>
                          <TableHead>Phone</TableHead>
                          <TableHead>Business</TableHead>
                          <TableHead>Registered</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {vendors.map(v => (
                          <TableRow key={v.id}>
                            <TableCell className="font-medium">{v.full_name}</TableCell>
                            <TableCell>{v.email}</TableCell>
                            <TableCell>{v.phone || "—"}</TableCell>
                            <TableCell>{v.business_name || "—"}</TableCell>
                            <TableCell>{new Date(v.created_at).toLocaleDateString()}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </>
                  )}

                  {reportType === "stalls" && (
                    <>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Stall #</TableHead>
                          <TableHead>Location</TableHead>
                          <TableHead>Size</TableHead>
                          <TableHead>Monthly Rent</TableHead>
                          <TableHead>Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {stalls.map(s => (
                          <TableRow key={s.id}>
                            <TableCell className="font-medium">{s.stall_number}</TableCell>
                            <TableCell>{s.location || "—"}</TableCell>
                            <TableCell>{s.size || "—"}</TableCell>
                            <TableCell>₱{Number(s.monthly_rent).toLocaleString()}</TableCell>
                            <TableCell>
                              <Badge variant="outline" className={
                                s.status === "occupied" ? "bg-primary/10 text-primary" : 
                                s.status === "maintenance" ? "bg-destructive/10 text-destructive" : 
                                "bg-secondary/10 text-secondary"
                              }>{s.status}</Badge>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </>
                  )}
                </Table>
              </div>
            )}
          </div>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default AdminReports;
