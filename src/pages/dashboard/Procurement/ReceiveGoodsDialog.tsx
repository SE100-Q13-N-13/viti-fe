import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar, Loader2, Plus, X, Package, Wrench } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import {
  purchaseOrderService,
  type PurchaseOrderResponse,
  type ReceiveGoodsItemRequest,
} from "@/services/purchase-order.service";

interface ReceiveGoodsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  purchaseOrder: PurchaseOrderResponse | null;
  onSuccess: () => void;
}

interface ReceiveItem {
  id: string;
  itemType: "PRODUCT" | "PART_COMPONENT";
  productVariantId?: string;
  partComponentId?: string;
  displayName: string;
  displayCode: string;
  quantityOrdered: number;
  quantityReceived: number;
  serialNumbers: string[];
  unitPrice: number;
}

export default function ReceiveGoodsDialog({
  open,
  onOpenChange,
  purchaseOrder,
  onSuccess,
}: ReceiveGoodsDialogProps) {
  const [loading, setLoading] = useState(false);
  const [actualDeliveryDate, setActualDeliveryDate] = useState<
    Date | undefined
  >(new Date());
  const [items, setItems] = useState<ReceiveItem[]>([]);
  const [expandedItemId, setExpandedItemId] = useState<string | null>(null);
  const [serialInput, setSerialInput] = useState("");

  useEffect(() => {
    if (open && purchaseOrder) {
      // Initialize items from purchase order
      const initialItems: ReceiveItem[] = purchaseOrder.items.map((item) => {
        let displayName = "";
        let displayCode = "";
        let itemType: "PRODUCT" | "PART_COMPONENT" = "PRODUCT";
        let productVariantId: string | undefined;
        let partComponentId: string | undefined;

        if (item.productVariant) {
          itemType = "PRODUCT";
          productVariantId = item.productVariant.id;
          displayName = `${item.productVariant.productName} - ${item.productVariant.variantName}`;
          displayCode = item.productVariant.sku;
        } else if (item.partComponent) {
          itemType = "PART_COMPONENT";
          partComponentId = item.partComponent.id;
          displayName = item.partComponent.partName;
          displayCode = item.partComponent.partNumber;
        }

        return {
          id: item.id,
          itemType,
          productVariantId,
          partComponentId,
          displayName,
          displayCode,
          quantityOrdered: item.quantityOrdered,
          quantityReceived: item.quantityOrdered, // Default to ordered quantity
          serialNumbers: [],
          unitPrice: item.unitPrice,
        };
      });
      setItems(initialItems);
    }
  }, [open, purchaseOrder]);

  const handleQuantityChange = (itemId: string, quantity: number) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === itemId
          ? {
              ...item,
              quantityReceived: Math.max(0, quantity),
              // Clear serial numbers if quantity changes for products
              serialNumbers:
                item.itemType === "PRODUCT" &&
                quantity !== item.serialNumbers.length
                  ? []
                  : item.serialNumbers,
            }
          : item,
      ),
    );
  };

  const handleAddSerial = (itemId: string) => {
    if (!serialInput.trim()) {
      toast.error("Please enter a serial number");
      return;
    }

    const item = items.find((i) => i.id === itemId);
    if (!item) return;

    // Check if serial already exists in this item
    if (item.serialNumbers.includes(serialInput.trim())) {
      toast.error("Serial number already added");
      return;
    }

    // Check if we've reached the quantity limit
    if (item.serialNumbers.length >= item.quantityReceived) {
      toast.error("Cannot add more serial numbers than quantity received");
      return;
    }

    setItems((prev) =>
      prev.map((i) =>
        i.id === itemId
          ? {
              ...i,
              serialNumbers: [...i.serialNumbers, serialInput.trim()],
            }
          : i,
      ),
    );

    setSerialInput("");
  };

  const handleRemoveSerial = (itemId: string, serial: string) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === itemId
          ? {
              ...item,
              serialNumbers: item.serialNumbers.filter((s) => s !== serial),
            }
          : item,
      ),
    );
  };

  const validateSubmission = (): string | null => {
    // Check if all product items have correct number of serials
    for (const item of items) {
      if (item.itemType === "PRODUCT" && item.quantityReceived > 0) {
        if (item.serialNumbers.length !== item.quantityReceived) {
          return `${item.displayName}: Must provide exactly ${item.quantityReceived} serial numbers (currently have ${item.serialNumbers.length})`;
        }
      }
    }
    return null;
  };

  const handleSubmit = async () => {
    const validationError = validateSubmission();
    if (validationError) {
      toast.error(validationError);
      return;
    }

    if (!purchaseOrder) return;

    setLoading(true);
    try {
      const requestItems: ReceiveGoodsItemRequest[] = items.map((item) => ({
        productVariantId: item.productVariantId,
        partComponentId: item.partComponentId,
        quantityReceived: item.quantityReceived,
        serialNumbers:
          item.itemType === "PRODUCT" ? item.serialNumbers : undefined,
      }));

      await purchaseOrderService.receiveGoods(purchaseOrder.id, {
        actualDeliveryDate: actualDeliveryDate
          ? format(actualDeliveryDate, "yyyy-MM-dd")
          : undefined,
        items: requestItems,
      });

      toast.success("Goods received successfully and added to inventory");
      handleClose();
      onSuccess();
    } catch (error: any) {
      console.error("Error receiving goods:", error);
      toast.error(error.response?.data?.message || "Failed to receive goods");
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setItems([]);
    setExpandedItemId(null);
    setSerialInput("");
    setActualDeliveryDate(new Date());
    onOpenChange(false);
  };

  if (!purchaseOrder) return null;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-4xl max-h-[95vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl md:text-2xl font-bold text-slate-800">
            Receive Goods - {purchaseOrder.poNumber}
          </DialogTitle>
          <div className="text-sm text-slate-600 mt-2">
            <div>Supplier: {purchaseOrder.supplier.name}</div>
            <div className="flex flex-col sm:flex-row sm:gap-4 mt-1">
              <span>Contact: {purchaseOrder.supplier.contactName}</span>
              <span>Phone: {purchaseOrder.supplier.phone}</span>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4">
          {/* Actual Delivery Date */}
          <div className="space-y-2">
            <Label>Actual Delivery Date</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className="w-full justify-start text-left font-normal"
                >
                  <Calendar className="mr-2 h-4 w-4" />
                  {actualDeliveryDate
                    ? format(actualDeliveryDate, "MMM dd, yyyy")
                    : "Pick a date"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <CalendarComponent
                  mode="single"
                  selected={actualDeliveryDate}
                  onSelect={setActualDeliveryDate}
                />
              </PopoverContent>
            </Popover>
          </div>

          {/* Items List - Mobile Responsive */}
          <div className="space-y-3">
            <h3 className="font-semibold text-slate-700">Items to Receive</h3>

            {/* Desktop Table View */}
            <div className="hidden md:block border rounded-lg overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50">
                    <TableHead>Type</TableHead>
                    <TableHead>Item</TableHead>
                    <TableHead>Code</TableHead>
                    <TableHead className="text-center">Ordered</TableHead>
                    <TableHead className="text-center">Receive</TableHead>
                    <TableHead>Serials</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={
                            item.itemType === "PRODUCT"
                              ? "bg-blue-50 text-blue-700 border-blue-200"
                              : "bg-amber-50 text-amber-700 border-amber-200"
                          }
                        >
                          {item.itemType === "PRODUCT" ? (
                            <Package className="w-3 h-3 mr-1" />
                          ) : (
                            <Wrench className="w-3 h-3 mr-1" />
                          )}
                          {item.itemType === "PRODUCT" ? "Product" : "Part"}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-medium">
                        {item.displayName}
                      </TableCell>
                      <TableCell className="text-slate-600">
                        {item.displayCode}
                      </TableCell>
                      <TableCell className="text-center">
                        {item.quantityOrdered}
                      </TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          min={0}
                          max={item.quantityOrdered}
                          value={item.quantityReceived}
                          onChange={(e) =>
                            handleQuantityChange(
                              item.id,
                              Number(e.target.value),
                            )
                          }
                          className="w-20 text-center"
                        />
                      </TableCell>
                      <TableCell>
                        {item.itemType === "PRODUCT" ? (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              setExpandedItemId(
                                expandedItemId === item.id ? null : item.id,
                              )
                            }
                            className={
                              item.serialNumbers.length ===
                              item.quantityReceived
                                ? "border-green-500 text-green-700"
                                : "border-amber-500 text-amber-700"
                            }
                          >
                            {item.serialNumbers.length}/{item.quantityReceived}
                          </Button>
                        ) : (
                          <span className="text-slate-400 text-sm">N/A</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {/* Mobile Card View */}
            <div className="md:hidden space-y-3">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="border rounded-lg p-4 bg-white shadow-sm space-y-3"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge
                          variant="outline"
                          className={
                            item.itemType === "PRODUCT"
                              ? "bg-blue-50 text-blue-700 border-blue-200"
                              : "bg-amber-50 text-amber-700 border-amber-200"
                          }
                        >
                          {item.itemType === "PRODUCT" ? (
                            <Package className="w-3 h-3 mr-1" />
                          ) : (
                            <Wrench className="w-3 h-3 mr-1" />
                          )}
                          {item.itemType === "PRODUCT" ? "Product" : "Part"}
                        </Badge>
                      </div>
                      <div className="font-medium text-slate-800">
                        {item.displayName}
                      </div>
                      <div className="text-sm text-slate-500">
                        {item.displayCode}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label className="text-xs text-slate-500">Ordered</Label>
                      <div className="font-semibold">
                        {item.quantityOrdered}
                      </div>
                    </div>
                    <div>
                      <Label className="text-xs text-slate-500">Receive</Label>
                      <Input
                        type="number"
                        min={0}
                        max={item.quantityOrdered}
                        value={item.quantityReceived}
                        onChange={(e) =>
                          handleQuantityChange(item.id, Number(e.target.value))
                        }
                        className="h-9"
                      />
                    </div>
                  </div>

                  {item.itemType === "PRODUCT" && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setExpandedItemId(
                          expandedItemId === item.id ? null : item.id,
                        )
                      }
                      className={`w-full ${
                        item.serialNumbers.length === item.quantityReceived
                          ? "border-green-500 text-green-700"
                          : "border-amber-500 text-amber-700"
                      }`}
                    >
                      Serial Numbers: {item.serialNumbers.length}/
                      {item.quantityReceived}
                    </Button>
                  )}
                </div>
              ))}
            </div>

            {/* Serial Number Input Section */}
            {expandedItemId && (
              <div className="border rounded-lg p-4 bg-blue-50 space-y-3">
                {(() => {
                  const item = items.find((i) => i.id === expandedItemId);
                  if (!item || item.itemType !== "PRODUCT") return null;

                  return (
                    <>
                      <div className="flex items-center justify-between">
                        <h4 className="font-semibold text-slate-700">
                          Serial Numbers for {item.displayName}
                        </h4>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setExpandedItemId(null)}
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>

                      <div className="flex gap-2">
                        <Input
                          placeholder="Enter serial number"
                          value={serialInput}
                          onChange={(e) => setSerialInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              handleAddSerial(item.id);
                            }
                          }}
                          className="bg-white"
                        />
                        <Button
                          onClick={() => handleAddSerial(item.id)}
                          size="sm"
                          className="bg-gradient-to-r from-indigo-600 to-indigo-700"
                        >
                          <Plus className="w-4 h-4" />
                        </Button>
                      </div>

                      {item.serialNumbers.length > 0 && (
                        <div className="space-y-2">
                          <div className="text-sm font-medium text-slate-600">
                            Added Serials ({item.serialNumbers.length}/
                            {item.quantityReceived}):
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {item.serialNumbers.map((serial) => (
                              <Badge
                                key={serial}
                                variant="outline"
                                className="bg-white border-slate-300 pr-1"
                              >
                                {serial}
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-4 w-4 p-0 ml-1 hover:bg-red-100"
                                  onClick={() =>
                                    handleRemoveSerial(item.id, serial)
                                  }
                                >
                                  <X className="w-3 h-3 text-red-500" />
                                </Button>
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}

                      {item.serialNumbers.length < item.quantityReceived && (
                        <div className="text-xs text-amber-600">
                          ⚠️ Need{" "}
                          {item.quantityReceived - item.serialNumbers.length}{" "}
                          more serial number(s)
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>
            )}
          </div>
        </div>

        <DialogFooter className="flex-col sm:flex-row gap-2 mt-6">
          <Button
            variant="outline"
            onClick={handleClose}
            disabled={loading}
            className="w-full sm:w-auto"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={loading}
            className="w-full sm:w-auto bg-gradient-to-r from-green-600 to-green-700"
          >
            {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            Confirm Receipt & Stock In
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
