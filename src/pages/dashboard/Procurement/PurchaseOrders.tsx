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
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import {
  Plus,
  Search,
  Filter,
  Calendar,
  Edit,
  Trash2,
  Check,
  X,
  Loader2,
  ShoppingCart,
  Download,
} from "lucide-react";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { format } from "date-fns";
import DeleteConfirmDialog from "@/components/common/DeleteConfirmDialog";
import {
  PageContainer,
  PageHeader,
  EmptyState,
} from "@/components/layout/PageLayout";
import { toast } from "sonner";
import { exportService, type ExportColumn } from "@/services/export.service";
import {
  purchaseOrderService,
  type PurchaseOrderResponse,
} from "@/services/purchase-order.service";
import {
  supplierService,
  type SupplierResponse,
} from "@/services/supplier.service";
import CreatePurchaseOrderDialog from "./CreatePurchaseOrderDialog";
import ReceiveGoodsDialog from "./ReceiveGoodsDialog";

interface PurchaseOrder {
  id: string;
  poNumber: string;
  supplierId: string;
  supplier: string;
  contactName: string;
  createdDate: string;
  expectedDate: string;
  actualDate: string;
  totalAmount: string;
  status: "DRAFT" | "RECEIVED" | "CLOSED";
}

export default function PurchaseOrdersPage() {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isReceiveDialogOpen, setIsReceiveDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedPOForReceive, setSelectedPOForReceive] =
    useState<PurchaseOrderResponse | null>(null);
  const [orderToDelete, setOrderToDelete] = useState<{
    id: string;
    poNumber: string;
  } | null>(null);
  const [dateRange, setDateRange] = useState<{
    from: Date | undefined;
    to: Date | undefined;
  }>({
    from: undefined,
    to: undefined,
  });
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([]);
  const [suppliers, setSuppliers] = useState<SupplierResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState("all-status");
  const [supplierFilter, setSupplierFilter] = useState("all-suppliers");
  const itemsPerPage = 8;

  // Transform backend response to frontend format
  const transformPurchaseOrder = (
    po: PurchaseOrderResponse,
  ): PurchaseOrder => ({
    id: po.id,
    poNumber: po.poNumber,
    supplierId: po.supplier?.id || "",
    supplier: po.supplier?.name || "N/A",
    contactName: po.supplier?.contactName || "",
    createdDate: po.createdAt
      ? new Date(po.createdAt).toLocaleDateString("en-GB")
      : "",
    expectedDate: po.expectedDeliveryDate
      ? new Date(po.expectedDeliveryDate).toLocaleDateString("en-GB")
      : "",
    actualDate: po.actualDeliveryDate
      ? new Date(po.actualDeliveryDate).toLocaleDateString("en-GB")
      : "",
    totalAmount: po.totalAmount ? `$${po.totalAmount.toLocaleString()}` : "$0",
    status: po.status,
  });

  // Fetch purchase orders from API
  const fetchPurchaseOrders = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await purchaseOrderService.getAllPurchaseOrders();
      // Handle both direct array and paginated response
      const purchaseOrdersData = Array.isArray(response.data)
        ? response.data
        : (response.data as any)?.content || [];
      const transformedData = purchaseOrdersData.map(transformPurchaseOrder);
      setPurchaseOrders(transformedData);
    } catch (err: any) {
      console.error("Error fetching purchase orders:", err);
      if (err.response?.status === 401) {
        setError("Authentication required. Please sign in.");
      } else if (err.response?.status === 403) {
        setError("You don't have permission to view purchase orders.");
      } else if (err.response?.status === 400) {
        setError(
          "Backend data error. Some purchase order items may have invalid data.",
        );
      } else {
        setError(
          err.response?.data?.message || "Failed to fetch purchase orders",
        );
      }
    } finally {
      setLoading(false);
    }
  };

  // Fetch suppliers for dropdown
  const fetchSuppliers = async () => {
    try {
      const response = await supplierService.getAllSuppliers();
      // Handle both direct array and paginated response
      const suppliersData = Array.isArray(response.data)
        ? response.data
        : (response.data as any)?.content || [];
      setSuppliers(suppliersData);
    } catch (err) {
      console.error("Error fetching suppliers:", err);
    }
  };

  // Fetch data on component mount
  useEffect(() => {
    fetchPurchaseOrders();
    fetchSuppliers();
  }, []);

  // Filter purchase orders
  const filteredOrders = purchaseOrders.filter((order) => {
    const matchesSearch =
      order.poNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.supplier.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.contactName.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus =
      statusFilter === "all-status" ||
      order.status.toLowerCase() === statusFilter.toLowerCase();

    const matchesSupplier =
      supplierFilter === "all-suppliers" || order.supplierId === supplierFilter;

    return matchesSearch && matchesStatus && matchesSupplier;
  });

  // Calculate pagination
  const totalPages = Math.ceil(filteredOrders.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentOrders = filteredOrders.slice(startIndex, endIndex);

  const handleDeleteClick = (order: { id: string; poNumber: string }) => {
    setOrderToDelete(order);
    setIsDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (orderToDelete) {
      try {
        await purchaseOrderService.deletePurchaseOrder(orderToDelete.id);
        setIsDeleteDialogOpen(false);
        setOrderToDelete(null);
        fetchPurchaseOrders();
      } catch (err: any) {
        console.error("Error deleting purchase order:", err);
        alert(
          err.response?.data?.message ||
            "Failed to delete purchase order. Only DRAFT orders can be deleted.",
        );
      }
    }
  };

  const handleReceiveGoods = async (orderId: string) => {
    try {
      // Get the full order details to show in dialog
      const response = await purchaseOrderService.getPurchaseOrderById(orderId);
      setSelectedPOForReceive(response.data);
      setIsReceiveDialogOpen(true);
    } catch (err: any) {
      console.error("Error loading purchase order:", err);
      alert(err.response?.data?.message || "Failed to load purchase order");
    }
  };

  const handleCloseOrder = async (orderId: string) => {
    try {
      await purchaseOrderService.closePurchaseOrder(orderId);
      fetchPurchaseOrders();
    } catch (err: any) {
      console.error("Error closing order:", err);
      alert(err.response?.data?.message || "Failed to close purchase order");
    }
  };

  // Export purchase orders to Excel
  const handleExportExcel = () => {
    if (filteredOrders.length === 0) {
      toast.warning("No purchase orders to export");
      return;
    }

    const columns: ExportColumn<PurchaseOrder>[] = [
      { key: "poNumber", header: "PO Number" },
      { key: "createdDate", header: "Created Date" },
      { key: "supplier", header: "Supplier" },
      { key: "contactName", header: "Contact Name" },
      { key: "totalAmount", header: "Total Amount" },
      { key: "status", header: "Status" },
      { key: "expectedDate", header: "Expected Delivery" },
      { key: "actualDate", header: "Actual Delivery" },
    ];

    try {
      exportService.exportToExcel(
        filteredOrders,
        columns,
        "purchase_orders_export",
      );
      toast.success("Purchase orders exported successfully!");
    } catch (error) {
      console.error("Export error:", error);
      toast.error("Failed to export purchase orders");
    }
  };

  return (
    <PageContainer>
      <PageHeader
        title="Purchase Orders"
        subtitle="Manage and track your purchase orders"
        onRefresh={fetchPurchaseOrders}
      />

      {/* Action Button */}
      <div className="flex justify-end gap-3 mb-6">
        <Button
          onClick={handleExportExcel}
          className="bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white shadow-md"
        >
          <Download className="w-4 h-4 mr-2" />
          Export Excel
        </Button>
        <Button
          className="bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white shadow-md"
          onClick={() => setIsCreateDialogOpen(true)}
        >
          <Plus className="w-4 h-4 mr-2" />
          Create Purchase Order
        </Button>
      </div>

      {/* Dialogs */}
      <CreatePurchaseOrderDialog
        open={isCreateDialogOpen}
        onOpenChange={setIsCreateDialogOpen}
        onSuccess={fetchPurchaseOrders}
      />

      <ReceiveGoodsDialog
        open={isReceiveDialogOpen}
        onOpenChange={setIsReceiveDialogOpen}
        purchaseOrder={selectedPOForReceive}
        onSuccess={fetchPurchaseOrders}
      />

      <DeleteConfirmDialog
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
        onConfirm={handleDeleteConfirm}
        title="Delete Purchase Order"
        description={`Are you sure you want to delete purchase order ${orderToDelete?.poNumber}? This action cannot be undone.`}
      />

      {/* Filters and Content Below */}
      <div className="flex justify-end gap-3 mb-6 hidden">
        <Button
          className="bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white shadow-lg"
          onClick={() => setIsNewOrderOpen(true)}
        >
          <Plus className="w-4 h-4 mr-2" />
          New Purchase Order
        </Button>
      </div>

      {/* Error Display */}
      {error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg shadow-sm">
          {error}
        </div>
      )}

      {/* Main Card */}
      <Card className="shadow-lg border-0 bg-white/80 backdrop-blur-sm">
        <CardContent className="p-6 pt-0">
          {/* Filters */}
          <div className="flex flex-wrap items-center gap-3 mb-6 pt-6">
            <div className="relative flex-1 min-w-[200px] max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                placeholder="Search by PO number, supplier..."
                className="pl-10 bg-white border-slate-200"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <Button
              variant="outline"
              size="icon"
              className="shrink-0 border-slate-200 hover:bg-slate-50"
            >
              <Filter className="w-4 h-4" />
            </Button>

            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className="shrink-0 h-9 border-slate-200 hover:bg-slate-50"
                >
                  <Calendar className="w-4 h-4 mr-2" />
                  {dateRange.from ? (
                    dateRange.to ? (
                      <>
                        {format(dateRange.from, "MMM dd, yyyy")} -{" "}
                        {format(dateRange.to, "MMM dd, yyyy")}
                      </>
                    ) : (
                      format(dateRange.from, "MMM dd, yyyy")
                    )
                  ) : (
                    "All days"
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <CalendarComponent
                  mode="range"
                  selected={{ from: dateRange.from, to: dateRange.to }}
                  onSelect={(range) => {
                    setDateRange({
                      from: range?.from,
                      to: range?.to,
                    });
                  }}
                  numberOfMonths={2}
                  initialFocus
                />
              </PopoverContent>
            </Popover>

            <Select value={supplierFilter} onValueChange={setSupplierFilter}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="All suppliers" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all-suppliers">All suppliers</SelectItem>
                {suppliers.map((supplier) => (
                  <SelectItem key={supplier.id} value={supplier.id}>
                    {supplier.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[140px]">
                <SelectValue placeholder="All status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all-status">All status</SelectItem>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="received">Received</SelectItem>
                <SelectItem value="closed">Closed</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Table */}
          {loading ? (
            <div className="flex flex-col items-center justify-center py-16">
              <Loader2 className="w-10 h-10 animate-spin text-primary" />
              <span className="mt-3 text-gray-600">
                Loading purchase orders...
              </span>
            </div>
          ) : currentOrders.length === 0 ? (
            <EmptyState
              icon={<ShoppingCart className="w-8 h-8 text-slate-400" />}
              title="No purchase orders found"
              description="Create a new purchase order to get started"
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/50 hover:bg-slate-50/50 border-slate-100">
                  <TableHead className="font-semibold text-slate-600">
                    PO Number
                  </TableHead>
                  <TableHead className="font-semibold text-slate-600">
                    Supplier
                  </TableHead>
                  <TableHead className="font-semibold text-slate-600">
                    Created Date
                  </TableHead>
                  <TableHead className="font-semibold text-slate-600">
                    Expected Date
                  </TableHead>
                  <TableHead className="font-semibold text-slate-600">
                    Actual Date
                  </TableHead>
                  <TableHead className="font-semibold text-slate-600">
                    Total Amount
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
                {currentOrders.map((po) => (
                  <TableRow key={po.id}>
                    <TableCell>
                      <button
                        onClick={() =>
                          navigate(`/procurement/purchase-orders/${po.id}`)
                        }
                        className="font-medium text-indigo-900 hover:underline cursor-pointer"
                      >
                        {po.poNumber}
                      </button>
                    </TableCell>
                    <TableCell>
                      <div>
                        <div className="font-medium text-gray-900">
                          {po.supplier}
                        </div>
                        <div className="text-sm text-gray-500">
                          {po.contactName}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-gray-700">
                      {po.createdDate}
                    </TableCell>
                    <TableCell className="text-gray-700">
                      {po.expectedDate}
                    </TableCell>
                    <TableCell className="text-gray-700">
                      {po.actualDate}
                    </TableCell>
                    <TableCell className="font-medium text-gray-900">
                      {po.totalAmount}
                    </TableCell>
                    <TableCell>
                      <Badge
                        className={
                          po.status === "DRAFT"
                            ? "bg-yellow-100 text-yellow-700 hover:bg-yellow-100"
                            : po.status === "RECEIVED"
                              ? "bg-green-100 text-green-700 hover:bg-green-100"
                              : "bg-gray-100 text-gray-700 hover:bg-gray-100"
                        }
                      >
                        {po.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-center gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          title="Edit"
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        {po.status === "DRAFT" && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() =>
                              handleDeleteClick({
                                id: po.id,
                                poNumber: po.poNumber,
                              })
                            }
                            title="Delete (DRAFT only)"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        )}
                        {po.status === "DRAFT" && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-green-600"
                            onClick={() => handleReceiveGoods(po.id)}
                            title="Receive Goods"
                          >
                            <Check className="w-4 h-4" />
                          </Button>
                        )}
                        {po.status === "RECEIVED" && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-blue-600"
                            onClick={() => handleCloseOrder(po.id)}
                            title="Close Order"
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}

          {/* Pagination */}
          <div className="flex items-center justify-between mt-6">
            <Pagination>
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    onClick={() =>
                      setCurrentPage((prev) => Math.max(1, prev - 1))
                    }
                    className={
                      currentPage === 1
                        ? "pointer-events-none opacity-50"
                        : "cursor-pointer"
                    }
                  />
                </PaginationItem>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                  (page) => (
                    <PaginationItem key={page}>
                      <PaginationLink
                        onClick={() => setCurrentPage(page)}
                        isActive={currentPage === page}
                        className={`cursor-pointer ${currentPage === page ? "bg-primary text-white hover:bg-primary/90" : "text-black"}`}
                      >
                        {page}
                      </PaginationLink>
                    </PaginationItem>
                  ),
                )}
                <PaginationItem>
                  <PaginationNext
                    onClick={() =>
                      setCurrentPage((prev) => Math.min(totalPages, prev + 1))
                    }
                    className={
                      currentPage === totalPages
                        ? "pointer-events-none opacity-50"
                        : "cursor-pointer"
                    }
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </div>
        </CardContent>
      </Card>
    </PageContainer>
  );
}
