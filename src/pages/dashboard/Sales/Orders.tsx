import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { format } from "date-fns";
import {
  Search,
  Trash2,
  Eye,
  CheckCircle,
  XCircle,
  ShoppingCart,
  Loader2,
  CalendarIcon,
  Download,
} from "lucide-react";
import { useState, useEffect, useMemo } from "react";
import DeleteConfirmDialog from "@/components/common/DeleteConfirmDialog";
import { orderService, type OrderResponse } from "@/services/order.service";
import { toast } from "sonner";
import {
  PageContainer,
  PageHeader,
  PageError,
  EmptyState,
} from "@/components/layout/PageLayout";
import { exportService, type ExportColumn } from "@/services/export.service";
import type { DateRange } from "react-day-picker";

interface Order {
  id: string;
  orderNumber: string;
  customer: string;
  phone: string;
  orderType: string;
  date: string;
  rawDate: Date;
  totalAmount: string;
  status: "PENDING" | "CONFIRMED" | "COMPLETED" | "CANCELLED";
}

export default function OrdersPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [orderToDelete, setOrderToDelete] = useState<{
    id: string;
    orderNumber: string;
  } | null>(null);
  const [allOrders, setAllOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState("all-status");
  const [typeFilter, setTypeFilter] = useState("all-type");
  const [dateRange, setDateRange] = useState<DateRange | undefined>(undefined);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Transform backend response to frontend format
  const transformOrder = (o: OrderResponse): Order => {
    const createdDate = o.createdAt ? new Date(o.createdAt) : new Date();
    return {
      id: o.id,
      orderNumber: o.orderNumber,
      customer: o.customer?.fullName || o.guestName || "Guest",
      phone: o.customer?.phone || o.guestPhone || "N/A",
      orderType: o.orderType,
      date: createdDate.toLocaleDateString("en-GB"),
      rawDate: createdDate,
      totalAmount: `$${o.finalAmount?.toLocaleString() || 0}`,
      status: o.status as "PENDING" | "CONFIRMED" | "COMPLETED" | "CANCELLED",
    };
  };

  // Fetch ALL orders from API (backend doesn't support filtering)
  const fetchOrders = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await orderService.getAllOrders({
        page: 0,
        size: 1000, // Fetch all orders
      });
      const transformedData = (response.data.content || []).map(transformOrder);
      // Sort by date descending (latest first)
      transformedData.sort((a, b) => b.rawDate.getTime() - a.rawDate.getTime());
      setAllOrders(transformedData);
    } catch (err: any) {
      console.error("Error fetching orders:", err);
      if (err.response?.status === 401) {
        setError("Authentication required. Please sign in.");
      } else if (err.response?.status === 403) {
        setError("You don't have permission to view orders.");
      } else if (err.response?.status === 404) {
        setError("Orders endpoint not found. Please contact support.");
      } else {
        setError(
          err.response?.data?.message ||
            "Failed to fetch orders. The API endpoint may not be available.",
        );
      }
      toast.error(err.response?.data?.message || "Failed to fetch orders");
    } finally {
      setLoading(false);
    }
  };

  // Fetch orders on mount
  useEffect(() => {
    fetchOrders(0);
  }, []);

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [statusFilter, typeFilter, dateRange, searchTerm]);

  // Filter orders client-side
  const filteredOrders = useMemo(() => {
    return allOrders.filter((order) => {
      // Search filter
      const matchesSearch =
        searchTerm === "" ||
        order.orderNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
        order.customer.toLowerCase().includes(searchTerm.toLowerCase()) ||
        order.phone.includes(searchTerm);

      // Status filter
      const matchesStatus =
        statusFilter === "all-status" || order.status === statusFilter;

      // Type filter
      const matchesType =
        typeFilter === "all-type" || order.orderType === typeFilter;

      // Date range filter
      let matchesDate = true;
      if (dateRange?.from) {
        const orderDate = order.rawDate;
        const startOfDay = new Date(dateRange.from);
        startOfDay.setHours(0, 0, 0, 0);
        matchesDate = orderDate >= startOfDay;

        if (dateRange?.to) {
          const endOfDay = new Date(dateRange.to);
          endOfDay.setHours(23, 59, 59, 999);
          matchesDate = matchesDate && orderDate <= endOfDay;
        }
      }

      return matchesSearch && matchesStatus && matchesType && matchesDate;
    });
  }, [allOrders, searchTerm, statusFilter, typeFilter, dateRange]);

  // Pagination
  const totalPages = Math.ceil(filteredOrders.length / itemsPerPage);
  const paginatedOrders = filteredOrders.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage,
  );

  const handlePageChange = (newPage: number) => {
    if (newPage >= 0 && newPage < totalPages) {
      setCurrentPage(newPage);
      fetchOrders(newPage);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleDeleteClick = (order: { id: string; orderNumber: string }) => {
    setOrderToDelete(order);
    setIsDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (orderToDelete) {
      try {
        await orderService.deleteOrder(orderToDelete.id);
        setIsDeleteDialogOpen(false);
        setOrderToDelete(null);
        fetchOrders(currentPage);
      } catch (err: any) {
        console.error("Error deleting order:", err);
        alert(err.response?.data?.message || "Failed to delete order");
      }
    }
  };

  const handleConfirmOrder = async (orderId: string) => {
    try {
      await orderService.confirmOrder(orderId);
      fetchOrders(currentPage);
    } catch (err: any) {
      console.error("Error confirming order:", err);
      alert(err.response?.data?.message || "Failed to confirm order");
    }
  };

  const handleCancelOrder = async (orderId: string) => {
    const reason = prompt("Enter cancellation reason:");
    if (!reason) return;

    try {
      await orderService.cancelOrder(orderId, reason);
      fetchOrders(currentPage);
    } catch (err: any) {
      console.error("Error canceling order:", err);
      alert(err.response?.data?.message || "Failed to cancel order");
    }
  };

  // Export orders to Excel
  const handleExportExcel = () => {
    if (filteredOrders.length === 0) {
      toast.warning("No orders to export");
      return;
    }

    const columns: ExportColumn<Order>[] = [
      { key: "orderNumber", header: "Order #" },
      { key: "date", header: "Date" },
      { key: "customer", header: "Customer" },
      { key: "phone", header: "Phone" },
      { key: "orderType", header: "Order Type" },
      { key: "totalAmount", header: "Total Amount" },
      { key: "status", header: "Status" },
    ];

    try {
      exportService.exportToExcel(filteredOrders, columns, "orders_export");
      toast.success("Orders exported successfully!");
    } catch (error) {
      console.error("Export error:", error);
      toast.error("Failed to export orders");
    }
  };

  return (
    <PageContainer>
      <PageHeader
        title="Order List"
        subtitle="Manage and track all customer orders"
        onRefresh={fetchOrders}
        isLoading={loading}
      />

      {/* Export Button */}
      <div className="flex justify-end mb-4">
        <Button
          onClick={handleExportExcel}
          className="bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white shadow-md"
        >
          <Download className="w-4 h-4 mr-2" />
          Export Excel
        </Button>
      </div>

      {/* Error Display */}
      {error && <PageError message={error} onRetry={fetchOrders} />}

      {/* Main Card */}
      <Card className="shadow-lg border-0 bg-white/80 backdrop-blur-sm">
        <CardContent className="p-4 md:p-6">
          {/* Filters */}
          <div className="flex flex-wrap items-center gap-3 mb-6">
            <div className="relative flex-1 min-w-[200px] max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                placeholder="Search orders..."
                className="pl-10 bg-white border-slate-200 focus:ring-primary"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            {/* Date Range Picker */}
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className="w-[240px] justify-start text-left font-normal border-slate-200"
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {dateRange?.from ? (
                    dateRange.to ? (
                      <>
                        {format(dateRange.from, "dd/MM/yyyy")} -{" "}
                        {format(dateRange.to, "dd/MM/yyyy")}
                      </>
                    ) : (
                      format(dateRange.from, "dd/MM/yyyy")
                    )
                  ) : (
                    <span>Pick date range</span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  initialFocus
                  mode="range"
                  defaultMonth={dateRange?.from}
                  selected={dateRange}
                  onSelect={setDateRange}
                  numberOfMonths={2}
                />
                <div className="p-2 border-t flex justify-end">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setDateRange(undefined)}
                  >
                    Clear
                  </Button>
                </div>
              </PopoverContent>
            </Popover>

            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-[150px] border-slate-200">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all-type">All type</SelectItem>
                <SelectItem value="OFFLINE">Offline</SelectItem>
                <SelectItem value="ONLINE_COD">Online COD</SelectItem>
                <SelectItem value="ONLINE_TRANSFER">Online Transfer</SelectItem>
              </SelectContent>
            </Select>

            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[130px] border-slate-200">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all-status">All status</SelectItem>
                <SelectItem value="PENDING">Pending</SelectItem>
                <SelectItem value="CONFIRMED">Confirmed</SelectItem>
                <SelectItem value="COMPLETED">Completed</SelectItem>
                <SelectItem value="CANCELLED">Cancelled</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Table */}
          {loading ? (
            <div className="flex flex-col items-center justify-center py-16">
              <Loader2 className="w-10 h-10 animate-spin text-primary" />
              <span className="mt-3 text-slate-500 font-medium">
                Loading orders...
              </span>
            </div>
          ) : paginatedOrders.length === 0 ? (
            <EmptyState
              icon={<ShoppingCart className="w-8 h-8 text-slate-400" />}
              title="No orders found"
              description="Try adjusting your search or filter criteria"
            />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50/50 hover:bg-slate-50/50 border-slate-100">
                    <TableHead className="font-semibold text-slate-600">
                      Order No.
                    </TableHead>
                    <TableHead className="font-semibold text-slate-600">
                      Customer
                    </TableHead>
                    <TableHead className="font-semibold text-slate-600">
                      Order Type
                    </TableHead>
                    <TableHead className="font-semibold text-slate-600">
                      Total Amount
                    </TableHead>
                    <TableHead className="font-semibold text-slate-600">
                      Created Date
                    </TableHead>
                    <TableHead className="font-semibold text-slate-600">
                      Status
                    </TableHead>
                    <TableHead className="text-center font-semibold text-slate-600">
                      Actions
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedOrders.map((order) => (
                    <TableRow
                      key={order.id}
                      className="border-slate-50 hover:bg-slate-50/50 transition-colors"
                    >
                      <TableCell>
                        <Badge
                          variant="outline"
                          className="font-mono bg-slate-50"
                        >
                          {order.orderNumber}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium text-slate-800">
                            {order.customer}
                          </div>
                          <div className="text-sm text-slate-500">
                            {order.phone}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="secondary"
                          className="bg-slate-100 text-slate-700"
                        >
                          {order.orderType}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-semibold text-slate-800">
                        {order.totalAmount}
                      </TableCell>
                      <TableCell className="text-slate-600">
                        {order.date}
                      </TableCell>
                      <TableCell>
                        <Badge
                          className={
                            order.status === "COMPLETED"
                              ? "bg-green-100 text-green-700 hover:bg-green-100"
                              : order.status === "CONFIRMED"
                                ? "bg-blue-100 text-blue-700 hover:bg-blue-100"
                                : order.status === "PENDING"
                                  ? "bg-amber-100 text-amber-700 hover:bg-amber-100"
                                  : "bg-red-100 text-red-700 hover:bg-red-100"
                          }
                        >
                          {order.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center justify-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 hover:bg-slate-100"
                            title="View details"
                          >
                            <Eye className="w-4 h-4 text-slate-600" />
                          </Button>
                          {order.status === "PENDING" && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 hover:bg-green-50 text-green-600"
                              onClick={() => handleConfirmOrder(order.id)}
                              title="Confirm order"
                            >
                              <CheckCircle className="w-4 h-4" />
                            </Button>
                          )}
                          {(order.status === "PENDING" ||
                            order.status === "CONFIRMED") && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 hover:bg-red-50 text-red-600"
                              onClick={() => handleCancelOrder(order.id)}
                              title="Cancel order"
                            >
                              <XCircle className="w-4 h-4" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 hover:bg-red-50 text-slate-600 hover:text-red-600"
                            onClick={() =>
                              handleDeleteClick({
                                id: order.id,
                                orderNumber: order.orderNumber,
                              })
                            }
                            title="Delete order"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}

          {/* Pagination */}
          {filteredOrders.length > 0 && (
            <div className="flex items-center justify-between pt-4 border-t border-slate-100">
              <p className="text-sm text-slate-500">
                Showing{" "}
                <span className="font-medium">
                  {(currentPage - 1) * itemsPerPage + 1}-
                  {Math.min(currentPage * itemsPerPage, filteredOrders.length)}
                </span>{" "}
                of <span className="font-medium">{filteredOrders.length}</span>{" "}
                orders
              </p>
              <Pagination>
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious
                      onClick={() => {
                        if (currentPage > 1) setCurrentPage(currentPage - 1);
                      }}
                      className={`cursor-pointer hover:bg-slate-100 ${
                        currentPage === 1
                          ? "pointer-events-none opacity-50"
                          : ""
                      }`}
                    />
                  </PaginationItem>
                  {Array.from({ length: Math.min(totalPages, 10) }, (_, i) => {
                    // Show first 5, last 5, or range around current page
                    let pageNum: number;
                    if (totalPages <= 10) {
                      pageNum = i + 1;
                    } else if (currentPage <= 5) {
                      pageNum = i + 1;
                    } else if (currentPage >= totalPages - 4) {
                      pageNum = totalPages - 9 + i;
                    } else {
                      pageNum = currentPage - 4 + i;
                    }
                    return (
                      <PaginationItem key={pageNum}>
                        <PaginationLink
                          onClick={() => setCurrentPage(pageNum)}
                          isActive={currentPage === pageNum}
                          className={`cursor-pointer text-black ${
                            currentPage === pageNum
                              ? "bg-primary hover:bg-primary/90"
                              : "hover:bg-slate-100"
                          }`}
                        >
                          {pageNum}
                        </PaginationLink>
                      </PaginationItem>
                    );
                  })}
                  <PaginationItem>
                    <PaginationNext
                      onClick={() => {
                        if (currentPage < totalPages)
                          setCurrentPage(currentPage + 1);
                      }}
                      className={`cursor-pointer hover:bg-slate-100 ${
                        currentPage === totalPages
                          ? "pointer-events-none opacity-50"
                          : ""
                      }`}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </div>
          )}
        </CardContent>
      </Card>

      <DeleteConfirmDialog
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
        itemName={`Order #${orderToDelete?.orderNumber || ""}`}
        onConfirm={handleDeleteConfirm}
        contextMessage="from the order list"
      />
    </PageContainer>
  );
}
