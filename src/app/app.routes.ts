import { Routes } from '@angular/router';

/*********** SITE **************/
import { LandingComponent } from './component/site/landing/landing.component';
import { SiteComponent } from './component/site/site/site.component';

/************ CONTENT **************/
import { ArticleComponent } from './component/content/article/article.component';
import { ComposeComponent } from './component/content/compose/compose.component';
import { GalleryComponent } from './component/content/gallery/gallery.component';
import { ShootComponent } from './component/content/shoot/shoot.component';
import { VideoComponent } from './component/content/video/video.component';
import { FilmComponent } from './component/content/film/film.component';
import { StreamComponent } from './component/content/stream/stream.component';
import { BroadcastComponent } from './component/content/broadcast/broadcast.component';
import { AlbumComponent } from './component/content/album/album.component';
import { RecordComponent } from './component/content/record/record.component';
import { ShopComponent } from './component/content/shop/shop.component';
import { ListComponent } from './component/content/list/list.component';
import { SaleComponent } from './component/content/sale/sale.component';

/************ ROUTES **************/

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: '/landing' },
  { path: 'landing', component: LandingComponent },
  {
    path: 'site',
    component: SiteComponent,
    children: [
      { path: 'article', component: ArticleComponent },
      { path: 'compose', component: ComposeComponent },
      { path: 'gallery', component: GalleryComponent },
      { path: 'shoot', component: ShootComponent },
      { path: 'video', component: VideoComponent },
      { path: 'film', component: FilmComponent },
      { path: 'stream', component: StreamComponent },
      { path: 'broadcast', component: BroadcastComponent },
      { path: 'album', component: AlbumComponent },
      { path: 'record', component: RecordComponent },
      { path: 'shop', component: ShopComponent },
      { path: 'list', component: ListComponent },
      { path: 'sale/:docid', component: SaleComponent },
    ],
  },
  { path: 'site/:docid', component: SiteComponent },
  { path: '**', redirectTo: '/landing' },
];
