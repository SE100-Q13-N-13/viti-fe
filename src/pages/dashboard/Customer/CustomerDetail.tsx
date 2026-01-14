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
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ChevronRight,
  BellIcon,
  Search,
  Calendar,
  Edit,
  Trash2,
  MoreHorizontal,
  X,
} from "lucide-react";
import { useState } from "react";
import {
  customerOrders as initialOrders,
  customerAddresses as initialAddresses,
} from "@/data/mockData";
import { useParams, useNavigate } from "react-router";

interface Order {
  id: number;
  orderNo: string;
  orderType: string;
  totalAmount: string;
  createdDate: string;
  status: "COMPLETED" | "PENDING" | "CANCELLED";
  employee: string;
}

interface Address {
  id: number;
  isPrimary: boolean;
  address: string;
  type: string;
  postalCode: string;
  createdDate: string;
}

export default function CustomerDetailPage() {
  const { customerName } = useParams();
  const navigate = useNavigate();

  const [customerData] = useState({
    name: "Phan Duy Minh",
    tier: "GOLD",
    tierProgress: "$ 500,000 more to be PLATINUM",
    phone: "+84972 188 726",
    email: "phanduyminh1262@gmail.com",
    notes: "",
  });

  const [orders] = useState<Order[]>(initialOrders);

  const [addresses] = useState<Address[]>(initialAddresses);

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-semibold">Customer Detail</h1>
        <div className="flex items-center gap-4">
          <span className="text-sm text-gray-600">
            Welcome {CURRENT_USER.role} {CURRENT_USER.name}
          </span>
          <Button variant="outline" size="icon">
            <BellIcon className="w-4 h-4" />
          </Button>
          <Button variant="outline" size="sm">
            CN
          </Button>
        </div>
      </div>

      {/* Breadcrumb */}
      <div className="flex items-center gap-2 mb-6 text-sm text-gray-600">
        <button
          onClick={() => navigate("/customer")}
          className="hover:text-gray-900"
        >
          Customer List
        </button>
        <ChevronRight className="w-4 h-4" />
        <span className="text-gray-900 font-medium">{customerData.name}</span>
      </div>

      <div className="grid grid-cols-[350px_1fr] gap-6">
        {/* Left Side - Customer Info */}
        <div>
          {/* Identity Section */}
          <div className="bg-white rounded-lg border shadow-sm p-6 mb-6">
            <h3 className="text-base font-semibold mb-4">Identity</h3>

            <div className="mb-6">
              <Label className="text-sm font-medium text-gray-700 mb-2 block">
                Name
              </Label>
              <div className="flex items-center gap-3">
                <Avatar className="h-10 w-10">
                  <AvatarFallback className="bg-gray-200 text-gray-700">
                    P
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 font-medium text-gray-900">
                  {customerData.name}
                </div>
                <Badge className="bg-yellow-100 text-yellow-700 hover:bg-yellow-100">
                  {customerData.tier}
                </Badge>
              </div>
            </div>

            <div className="mb-6">
              <Label className="text-sm font-medium text-gray-700 mb-1 block">
                Tier
              </Label>
              <div className="text-xs text-gray-600 mb-3">
                {customerData.tierProgress}
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-gray-700">
                  {customerData.tier}
                </span>
                <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                  <div className="h-full w-1/2 bg-indigo-900 rounded-full"></div>
                </div>
                <span className="text-xs font-medium text-gray-700">
                  PLATINUM
                </span>
              </div>
            </div>

            <div className="space-y-4 mb-6">
              <h4 className="text-sm font-semibold text-gray-900">Contact</h4>
              <div>
                <Label className="text-sm font-medium text-gray-700 block mb-1">
                  Phone
                </Label>
                <div className="text-sm text-gray-900">
                  {customerData.phone}
                </div>
              </div>
              <div>
                <Label className="text-sm font-medium text-gray-700 block mb-1">
                  Email
                </Label>
                <div className="text-sm text-gray-900">
                  {customerData.email}
                </div>
              </div>
            </div>

            <div>
              <Label className="text-sm font-medium text-gray-700 mb-2 block">
                Notes
              </Label>
              <Textarea
                placeholder="Type your message here."
                className="min-h-[120px] resize-none"
                value={customerData.notes}
              />
            </div>
          </div>
        </div>

        {/* Right Side - Tabs */}
        <div>
          <Tabs defaultValue="order-history" className="w-full">
            <TabsList className="mb-6">
              <TabsTrigger value="order-history">Order History</TabsTrigger>
              <TabsTrigger value="address">Address</TabsTrigger>
              <TabsTrigger value="loyalty">Loyalty</TabsTrigger>
              <TabsTrigger value="warranty">Warranty</TabsTrigger>
            </TabsList>

            <TabsContent value="order-history">
              <Card className="shadow-md">
                <CardContent className="p-6">
                  {/* Filters */}
                  <div className="flex items-center gap-3 mb-6">
                    <div className="relative flex-1 max-w-md">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <Input placeholder="Search" className="pl-10 bg-white" />
                    </div>

                    <Button variant="outline" className="shrink-0">
                      <Calendar className="w-4 h-4 mr-2" />
                      All days
                    </Button>

                    <Select defaultValue="all-type">
                      <SelectTrigger className="w-[140px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all-type">All type</SelectItem>
                        <SelectItem value="online">Online</SelectItem>
                        <SelectItem value="offline">Offline</SelectItem>
                      </SelectContent>
                    </Select>

                    <Select defaultValue="all-status">
                      <SelectTrigger className="w-[140px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all-status">All status</SelectItem>
                        <SelectItem value="completed">Completed</SelectItem>
                        <SelectItem value="pending">Pending</SelectItem>
                        <SelectItem value="cancelled">Cancelled</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Table */}
                  <div className="rounded-md border">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-gray-50">
                          <TableHead>Order No.</TableHead>
                          <TableHead>Order Type</TableHead>
                          <TableHead>Total Amount</TableHead>
                          <TableHead>Created Date</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Employee</TableHead>
                          <TableHead className="text-center">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {orders.map((order) => (
                          <TableRow key={order.id}>
                            <TableCell className="text-gray-700">
                              {order.orderNo}
                            </TableCell>
                            <TableCell>
                              <Badge className="bg-gray-100 text-gray-700 hover:bg-gray-100">
                                {order.orderType}
                              </Badge>
                            </TableCell>
                            <TableCell className="font-medium text-gray-900">
                              {order.totalAmount}
                            </TableCell>
                            <TableCell className="text-gray-700">
                              {order.createdDate}
                            </TableCell>
                            <TableCell>
                              <Badge
                                className={
                                  order.status === "COMPLETED"
                                    ? "bg-green-100 text-green-700 hover:bg-green-100"
                                    : order.status === "PENDING"
                                    ? "bg-yellow-100 text-yellow-700 hover:bg-yellow-100"
                                    : "bg-red-100 text-red-700 hover:bg-red-100"
                                }
                              >
                                {order.status}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-gray-700">
                              {order.employee}
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center justify-center gap-2">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8"
                                >
                                  <MoreHorizontal className="w-4 h-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8"
                                >
                                  <X className="w-4 h-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>

                  {/* Pagination */}
                  <div className="flex items-center justify-between mt-6">
                    <Pagination>
                      <PaginationContent>
                        <PaginationItem>
                          <PaginationPrevious href="#" />
                        </PaginationItem>
                        <PaginationItem>
                          <PaginationLink href="#" isActive>
                            1
                          </PaginationLink>
                        </PaginationItem>
                        <PaginationItem>
                          <PaginationNext href="#" />
                        </PaginationItem>
                      </PaginationContent>
                    </Pagination>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="address">
              <Card className="shadow-md">
                <CardContent className="p-6">
                  {/* Table */}
                  <div className="rounded-md border">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-gray-50">
                          <TableHead className="w-[80px]">Primary</TableHead>
                          <TableHead>Address</TableHead>
                          <TableHead>Type</TableHead>
                          <TableHead>Postal Code</TableHead>
                          <TableHead>Created Date</TableHead>
                          <TableHead className="text-center">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {addresses.map((address) => (
                          <TableRow key={address.id}>
                            <TableCell>
                              <Checkbox checked={address.isPrimary} />
                            </TableCell>
                            <TableCell className="text-gray-700">
                              {address.address}
                            </TableCell>
                            <TableCell className="text-gray-700">
                              {address.type}
                            </TableCell>
                            <TableCell className="text-gray-700">
                              {address.postalCode}
                            </TableCell>
                            <TableCell className="text-gray-700">
                              {address.createdDate}
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center justify-center gap-2">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8"
                                >
                                  <Edit className="w-4 h-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8"
                                >
                                  <MoreHorizontal className="w-4 h-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>

                  {/* Pagination */}
                  <div className="flex items-center justify-between mt-6">
                    <Pagination>
                      <PaginationContent>
                        <PaginationItem>
                          <PaginationPrevious href="#" />
                        </PaginationItem>
                        <PaginationItem>
                          <PaginationLink href="#" isActive>
                            1
                          </PaginationLink>
                        </PaginationItem>
                        <PaginationItem>
                          <PaginationNext href="#" />
                        </PaginationItem>
                      </PaginationContent>
                    </Pagination>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="loyalty">
              <Card className="shadow-md">
                <CardContent className="p-6">
                  <p className="text-gray-600">Loyalty points here...</p>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="warranty">
              <Card className="shadow-md">
                <CardContent className="p-6">
                  <p className="text-gray-600">Warranty information here...</p>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
