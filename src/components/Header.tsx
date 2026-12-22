import { useSession, signOut } from 'next-auth/react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { Menu, MenuButton, MenuItem, MenuItems } from '@headlessui/react';
import { ChevronDownIcon } from '@heroicons/react/24/outline';
import { PermissionGuard, useAuth, usePermission } from './auth/PermissionGuard';
import { PERMISSIONS } from '@/lib/permissions';
import { usePaymentNotifications } from '@/contexts/PaymentNotificationContext';
import { SeasonSelector } from './SeasonSelector';

/** Same rule as the phone tab bar: Home matches exactly, everything else by prefix. */
export function isActivePath(pathname: string, path: string) {
  return path === '/dashboard' ? pathname === '/dashboard' : pathname === path || pathname.startsWith(`${path}/`);
}

const PRIMARY_LINKS = [
  { href: '/dashboard', label: 'Home' },
  { href: '/dashboard/calendar', label: 'Calendar' },
  { href: '/dashboard/projects', label: 'Projects' },
  { href: '/dashboard/notes', label: 'Notes' },
];

const MORE_LINKS = [
  { href: '/dashboard/birthdays', label: 'Birthdays' },
  { href: '/dashboard/reimbursements', label: 'Reimbursements' },
  { href: '/dashboard/links', label: 'Links' },
  { href: '/dashboard/settings', label: 'Settings', permission: PERMISSIONS.MANAGE_SETTINGS },
];

const linkClass = (active: boolean) =>
  `flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition ${
    active ? 'bg-white/10 text-white' : 'text-neutral-300 hover:bg-white/5 hover:text-white'
  }`;

const menuItemClass =
  'block w-full px-4 py-2.5 text-left text-sm text-neutral-300 transition data-[focus]:bg-white/5 data-[focus]:text-white';

export function Header() {
  const { data: session } = useSession();
  const { role } = useAuth();
  const pathname = usePathname();
  const { unmatchedCount } = usePaymentNotifications();
  const canManageSettings = usePermission(PERMISSIONS.MANAGE_SETTINGS);

  if (!session) {
    return null;
  }

  const moreLinks = MORE_LINKS.filter((link) => !link.permission || canManageSettings);
  const moreActive = moreLinks.some((link) => isActivePath(pathname, link.href));

  return (
    <header className="sticky top-0 z-50 border-b border-white/8 bg-black backdrop-blur-xl">
      <div className="mx-auto max-w-[1600px] px-4 sm:px-6 lg:px-8">
        <div className="flex h-20 items-center justify-between gap-4">
          <Link href="/dashboard" className="group flex items-center gap-3">
            <Image
              src="/DSP_LOGO.png"
              alt="DSP Logo"
              width={40}
              height={40}
              className="rounded transition-opacity duration-200 group-hover:opacity-80"
            />
            <div className="hidden sm:block">
              <span className="block text-base font-semibold tracking-[0.08em] text-white uppercase">Dark Sky</span>
              <span className="block text-xs font-medium uppercase tracking-[0.2em] text-neutral-400">Ops Hub</span>
            </div>
          </Link>

          <div className="flex items-center gap-2 md:gap-3">
            <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
              {PRIMARY_LINKS.map((link) => {
                const active = isActivePath(pathname, link.href);
                return (
                  <Link key={link.href} href={link.href} aria-current={active ? 'page' : undefined} className={linkClass(active)}>
                    {link.label}
                  </Link>
                );
              })}

              <PermissionGuard permission={PERMISSIONS.VIEW_ALL_PAYMENTS}>
                <Link
                  href="/dashboard/payments"
                  aria-current={isActivePath(pathname, '/dashboard/payments') ? 'page' : undefined}
                  className={linkClass(isActivePath(pathname, '/dashboard/payments'))}
                >
                  Payments
                  {unmatchedCount > 0 && (
                    <span className="min-w-[20px] rounded-full bg-flag-solid px-1.5 py-0.5 text-center text-xs font-bold text-neutral-950">
                      {unmatchedCount}
                    </span>
                  )}
                </Link>
              </PermissionGuard>

              <Menu as="div" className="relative">
                <MenuButton className={linkClass(moreActive)}>
                  More
                  <ChevronDownIcon className="h-4 w-4" aria-hidden="true" />
                </MenuButton>
                <MenuItems
                  anchor={{ to: 'bottom end', gap: 8 }}
                  className="z-[200] w-52 rounded-2xl border border-white/10 bg-black py-1 focus:outline-none"
                >
                  {moreLinks.map((link) => (
                    <MenuItem key={link.href}>
                      <Link
                        href={link.href}
                        aria-current={isActivePath(pathname, link.href) ? 'page' : undefined}
                        className={`${menuItemClass} ${isActivePath(pathname, link.href) ? 'text-white' : ''}`}
                      >
                        {link.label}
                      </Link>
                    </MenuItem>
                  ))}
                </MenuItems>
              </Menu>
            </nav>

            <SeasonSelector />

            <Menu as="div" className="relative">
              <MenuButton
                aria-label="Open profile menu"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/5 transition hover:border-white/20 hover:bg-white/8"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white">
                  <span className="text-sm font-semibold text-neutral-950">
                    {session.user?.name?.charAt(0).toUpperCase() || 'U'}
                  </span>
                </div>
              </MenuButton>

              <MenuItems
                anchor={{ to: 'bottom end', gap: 8 }}
                className="z-[200] w-56 rounded-2xl border border-white/10 bg-black py-1 focus:outline-none"
              >
                <div className="border-b border-white/8 px-4 py-3">
                  <p className="text-sm font-medium text-white">{session.user?.name}</p>
                  <p className="text-xs text-neutral-400">{session.user?.email}</p>
                  <p className="text-xs capitalize text-neutral-400">{role} Role</p>
                </div>

                <MenuItem>
                  <Link href="/dashboard/profile" className={menuItemClass}>
                    Profile
                  </Link>
                </MenuItem>

                <PermissionGuard permission={PERMISSIONS.MANAGE_USERS}>
                  <MenuItem>
                    <Link href="/dashboard/users" className={menuItemClass}>
                      Users
                    </Link>
                  </MenuItem>
                </PermissionGuard>

                <MenuItem>
                  <button type="button" onClick={() => signOut({ callbackUrl: '/' })} className={menuItemClass}>
                    Sign Out
                  </button>
                </MenuItem>
              </MenuItems>
            </Menu>
          </div>
        </div>
      </div>
    </header>
  );
}
