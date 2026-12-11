import { useState, type InputHTMLAttributes } from "react";
import { Eye, EyeOff } from "lucide-react";
import { fieldClass } from "@/utils/stays";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & { label: string };
export default function PasswordField({ label, id, ...props }: Props) {
  const [visible, setVisible] = useState(false);
  return <div><label htmlFor={id} className="text-sm font-medium">{label}</label><div className="relative mt-2"><input {...props} id={id} type={visible ? "text" : "password"} className={`${fieldClass} min-h-12 pr-12`} /><button type="button" className="absolute inset-y-0 right-0 grid w-12 place-items-center text-text-secondary hover:text-primary" aria-label={`${visible ? "Hide" : "Show"} ${label.toLowerCase()}`} aria-pressed={visible} onClick={() => setVisible(!visible)}>{visible ? <EyeOff size={17} /> : <Eye size={17} />}</button></div></div>;
}
