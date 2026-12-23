import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import { Outlet, useLocation } from 'react-router';
import { Brand } from '@/components/Brand';
import { Button } from '@/components/ui/button';
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { sectionFor } from '@/features/admin/layout/nav';
import { NotificationCenter } from '@/features/admin/layout/NotificationCenter';
import { PatientSearch } from '@/features/admin/layout/PatientSearch';
import { SideNav } from '@/features/admin/layout/SideNav';
import { UserMenu } from '@/features/admin/layout/UserMenu';

export default function AdminLayout() {
  const [menu, setMenu] = useState(false);
  const { pathname } = useLocation();
  return (
    <div className="min-h-dvh text-sm lg:grid lg:grid-cols-[13.5rem_minmax(0,1fr)]">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
      >
        Saltar al contenido
      </a>
      <aside className="hidden border-r bg-card lg:block">
        <div className="sticky top-0 max-h-dvh overflow-y-auto pb-4">
          <div className="px-5 py-3.5">
            <Brand />
          </div>
          <SideNav />
        </div>
      </aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b bg-card px-2 sm:px-4 lg:px-6">
          <Sheet open={menu} onOpenChange={setMenu}>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="size-11 lg:hidden"
                aria-label="Abrir menú"
              >
                <Menu aria-hidden />
              </Button>
            </SheetTrigger>
            <SheetContent
              side="left"
              className="w-64 gap-3"
              showCloseButton={false}
              aria-describedby={undefined}
            >
              <div className="flex items-center justify-between py-2 pr-2 pl-5">
                <SheetTitle asChild>
                  <div>
                    <Brand />
                  </div>
                </SheetTitle>
                <SheetClose asChild>
                  <Button variant="ghost" size="icon" className="size-11" aria-label="Cerrar menú">
                    <X aria-hidden />
                  </Button>
                </SheetClose>
              </div>
              <SideNav onNavigate={() => setMenu(false)} />
            </SheetContent>
          </Sheet>
          <p className="mr-auto hidden font-medium text-muted-foreground md:block">
            {sectionFor(pathname)}
          </p>
          <PatientSearch />
          <NotificationCenter />
          <UserMenu />
        </header>
        <main id="contenido" tabIndex={-1} className="px-3 py-5 outline-none sm:px-4 lg:px-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
