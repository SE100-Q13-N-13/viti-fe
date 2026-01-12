import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authService } from "@/services/auth.service";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

export default function AccountTab() {
  const [user, setUser] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);

  const [passwords, setPasswords] = useState({
    oldPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  useEffect(() => {
    const currentUser = authService.getCurrentUser();
    if (currentUser) {
      setUser(currentUser);
    }
  }, []);

  const handlePassChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPasswords({ ...passwords, [e.target.id]: e.target.value });
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!passwords.oldPassword || !passwords.newPassword) {
      toast.warning("Please fill in all password fields");
      return;
    }

    if (passwords.newPassword !== passwords.confirmPassword) {
      toast.error("New passwords do not match");
      return;
    }

    if (passwords.newPassword.length < 6) {
      toast.warning("Password must be at least 6 characters");
      return;
    }

    setIsLoading(true);
    const toastId = toast.loading("Updating password...");

    try {
      const response = await authService.changePassword({
        oldPassword: passwords.oldPassword,
        newPassword: passwords.newPassword,
      });

      if (response.statusCode === 200) {
        toast.success("Password updated successfully", { id: toastId });
        setPasswords({ oldPassword: "", newPassword: "", confirmPassword: "" });
      } else {
        toast.error("Update failed", { 
          id: toastId, 
          description: response.message 
        });
      }
    } catch (err: any) {
      const errorMsg = err.response?.data?.message || "Failed to update password";
      toast.error("Error", { id: toastId, description: errorMsg });
    } finally {
      setIsLoading(false);
    }
  };

  if (!user) return null;

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <h2 className="text-xl font-bold mb-6">Account Details</h2>

      <div className="space-y-6 max-w-2xl">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
                <Label htmlFor="fullname" className="text-xs font-bold text-gray-500 uppercase">Full Name</Label>
                <Input 
                  id="fullname" 
                  value={user.fullName || user.username || ""} 
                  className="h-12 bg-gray-50 text-gray-600" 
                  readOnly 
                />
            </div>
            <div className="space-y-2">
                <Label htmlFor="phone" className="text-xs font-bold text-gray-500 uppercase">Phone</Label>
                <Input 
                  id="phone" 
                  value={user.phone || ""} 
                  className="h-12 bg-gray-50 text-gray-600" 
                  readOnly 
                  placeholder="No phone number"
                />
            </div>
        </div>
        
        <div className="space-y-2">
            <Label htmlFor="username" className="text-xs font-bold text-gray-500 uppercase">Username / Display Name</Label>
            <Input 
              id="username" 
              value={user.username || ""} 
              className="h-12 bg-gray-50 text-gray-600" 
              readOnly 
            />
        </div>

        <div className="space-y-2">
            <Label htmlFor="email" className="text-xs font-bold text-gray-500 uppercase">Email</Label>
            <Input 
              id="email" 
              value={user.email || ""} 
              className="h-12 bg-gray-50 text-gray-600" 
              readOnly 
            />
        </div>

        <form onSubmit={handleChangePassword} className="space-y-6 pt-8 border-t border-gray-100 mt-8">
            <h3 className="text-lg font-bold">Password Change</h3>
            
            <div className="space-y-2">
                <Label htmlFor="oldPassword" className="text-xs font-bold text-gray-500 uppercase">Old Password</Label>
                <Input 
                  id="oldPassword" 
                  type="password" 
                  placeholder="••••••••" 
                  className="h-12 bg-white" 
                  value={passwords.oldPassword}
                  onChange={handlePassChange}
                />
            </div>

            <div className="space-y-2">
                <Label htmlFor="newPassword" className="text-xs font-bold text-gray-500 uppercase">New Password</Label>
                <Input 
                  id="newPassword" 
                  type="password" 
                  placeholder="••••••••" 
                  className="h-12 bg-white" 
                  value={passwords.newPassword}
                  onChange={handlePassChange}
                />
            </div>

            <div className="space-y-2">
                <Label htmlFor="confirmPassword" className="text-xs font-bold text-gray-500 uppercase">Repeat New Password</Label>
                <Input 
                  id="confirmPassword" 
                  type="password" 
                  placeholder="••••••••" 
                  className="h-12 bg-white" 
                  value={passwords.confirmPassword}
                  onChange={handlePassChange}
                />
            </div>

            <Button 
              type="submit" 
              className="bg-black hover:bg-gray-800 text-white h-12 px-8 rounded-md mt-4 cursor-pointer min-w-40"
              disabled={isLoading}
            >
              {isLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              {isLoading ? "Saving..." : "Save Changes"}
            </Button>
        </form>
      </div>
    </div>
  );
}