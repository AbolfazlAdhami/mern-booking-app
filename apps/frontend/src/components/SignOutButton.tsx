import { useLogoutMutation } from "@/store/api";
import { useAppContext } from "../contexts/AppContext";

const SignOutButton = () => {
  const { showToast } = useAppContext();
  const [logout, { isLoading }] = useLogoutMutation();

  const handleClick = async () => {
    const result = await logout();
    if (result.error) {
      showToast({ message: result.error.message ?? "Could not sign out.", type: "ERROR" });
      return;
    }

    showToast({ message: "Signed Out!", type: "SUCCESS" });
  };

  return (
    <button type="button" disabled={isLoading} onClick={handleClick} className="rounded-lg border border-border-strong px-4 py-2 text-sm font-semibold hover:bg-surface-secondary">
      Sign Out
    </button>
  );
};

export default SignOutButton;
