/**
 * The design system's public surface. Import from "@/components/ui" —
 * never reach into a file directly, so a component can be moved or split
 * without touching call sites. Files inside this folder import each other
 * by relative path, never through this barrel.
 */

// Actions
export { Button, ButtonLink, buttonClass, type ButtonTone } from "./Button";

// Layout
export { Panel, Facts, Notice } from "./Panel";
export { Dialog } from "./Dialog";
export { Toast } from "./Toast";
export { DateTimeInput } from "./DateTimeInput";

// Data display
export { Icon, type IconName } from "./Icon";
export { Logo } from "./Logo";
export { QrCode } from "./QrCode";
export { StatusBadge, type BadgeTone } from "./StatusBadge";
export { DataTable, type Column } from "./DataTable";
export { StatTile, StatGrid, type StatTileProps, type StatTone } from "./StatTile";
export { RowLead, ProgressBar, initialsOf } from "./RowLead";
export { LocalTime } from "./LocalTime";

// States
export { Skeleton } from "./Skeleton";
export { EmptyState } from "./EmptyState";
export { ErrorState } from "./ErrorState";
export { RetryButton } from "./RetryButton";

// Forms
export { Field, FormError, SubmitButton, TextInput, TextArea, Select, Checkbox, errorProps, inputClass } from "./FormFields";
export { CodeInput } from "./CodeInput";
