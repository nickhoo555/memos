import { Globe2Icon, LockIcon, UsersIcon } from "lucide-react";
import { Visibility } from "@/types/proto/api/v1/memo_service";
import { cn } from "@/utils";

interface Props {
  visibility: Visibility;
  className?: string;
}

const VisibilityIcon = (props: Props) => {
  const { className, visibility } = props;

  let VIcon = null;
  let colorClass = "";

  if (visibility === Visibility.PRIVATE) {
    VIcon = LockIcon;
    colorClass = "text-green-300 dark:text-green-400";
  } else if (visibility === Visibility.PROTECTED) {
    VIcon = UsersIcon;
    colorClass = "text-yellow-300 dark:text-yellow-400";
  } else if (visibility === Visibility.PUBLIC) {
    VIcon = Globe2Icon;
    colorClass = "text-red-300 dark:text-red-400";
  }

  if (!VIcon) {
    return null;
  }

  return <VIcon className={cn("w-4 h-auto", colorClass, className)} />;
};

export default VisibilityIcon;
