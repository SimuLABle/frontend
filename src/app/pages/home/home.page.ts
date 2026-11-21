import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TuiButton } from '@taiga-ui/core';
import { ThemeService } from '../../shared/services/theme.service';

@Component({
  selector: 'app-home-page',
  standalone: true,
  imports: [TuiButton, RouterLink],
  template: `
  <section aria-labelledby="home-title" class="overflow-hidden bg-bg">
    <div
      class="mx-auto grid max-w-6xl items-center gap-10 px-5 py-12
            sm:px-8 sm:py-16 lg:grid-cols-2 lg:gap-12 lg:py-20"
    >
      <div>
        <h1
          id="home-title"
          class="font-title text-4xl leading-[1.06] font-extrabold tracking-tight
                text-text sm:text-5xl xl:text-6xl"
        >
          Simulations<br />
          <span class="text-accent">Ludiques</span><br />
          d’<span class="text-accent">Automates</span><br />
          en <span class="text-accent">Bac à sable</span>
        </h1>

        <p class="mt-5 max-w-md text-base font-bold leading-relaxed text-text-secondary sm:text-lg uppercase">
          Imagine, code et observe des automates dans un bac à sable.
        </p>

        <div class="mt-7 flex flex-wrap items-center gap-3">
          <a tuiButton appearance="primary" size="m" routerLink="/environments">
            Lancer une simulation
          </a>

          <a
            tuiButton
            appearance="secondary"
            size="m"
            routerLink="/"
            fragment="a-propos"
          >
            Découvrir le projet
          </a>
        </div>
      </div>

      <div
        class="relative isolate mx-auto aspect-[5/4] w-full max-w-md lg:max-w-none"
        aria-hidden="true"
      >
        <div
          class="absolute inset-[14%] -z-10 rounded-full bg-accent-light-soft/50 blur-3xl"
        ></div>

        <!-- TODO: Change with higher resolution images -->

        <img
          src="images/home/hero-simulation-blue.png"
          alt=""
          class="absolute bottom-[8%] left-[3%] aspect-[4/3] w-[46%]
                -rotate-8 rounded-xl border-2 border-bg-secondary object-cover shadow-custom"
        />

        <div
          class="absolute top-[3%] left-[18%] z-20 aspect-[4/3] w-[43%]
                -rotate-4 overflow-hidden rounded-xl border-2 border-bg-secondary shadow-custom"
        >
          <img
            [src]="darkMode()
              ? 'images/home/hero-simulation-main-dark.png'
              : 'images/home/hero-simulation-main-light.png'"
            alt=""
            class="block h-full w-full scale-[1.05] object-cover"
          />
        </div>
        
        <img
          src="images/home/hero-simulation-grid.png"
          alt=""
          fetchpriority="high"
          class="absolute top-[19%] right-[3%] z-10 aspect-[4/3] w-[70%]
                rotate-2 rounded-xl border-2 border-bg-secondary object-cover shadow-custom"
        />
      </div>
    </div>
  </section>

  <section
    id="a-propos"
    aria-labelledby="about-title"
    class="scroll-mt-24 bg-bg-secondary"
  >
    <div
      class="mx-auto grid max-w-6xl gap-5 px-5 py-12 sm:px-8 sm:py-16
            lg:grid-cols-2 lg:gap-12"
    >
      <h2
        id="about-title"
        class="max-w-md font-title text-3xl font-bold tracking-tight text-text sm:text-4xl"
      >
        Comprendre les automates en les faisant tourner
      </h2>

      <div class="space-y-3 text-base leading-relaxed text-text-secondary">
        <p>
          SimuLABle te permet d’explorer les automates par l’expérimentation.
          Pars d’un état initial, lance la simulation et observe son évolution
          étape par étape.
        </p>
        <p>
          Change ensuite une règle ou la disposition de départ, puis relance la
          simulation pour comparer les résultats.
        </p>
      </div>
    </div>
  </section>

  <section aria-labelledby="sandbox-title" class="bg-bg">
    <div class="mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
      <h2
        id="sandbox-title"
        class="font-title text-3xl font-bold tracking-tight text-text sm:text-4xl"
      >
        Le bac à sable
      </h2>

      <div class="mt-6 grid gap-4 md:grid-cols-3">
        <article class="rounded-2xl border border-border-soft bg-bg-secondary p-5">
          <h3 class="font-title text-lg font-semibold text-text">
            Choisis un environnement
          </h3>
          <p class="mt-2 leading-relaxed text-text-secondary">
            Choisis une grille et définis l’état de départ de ta simulation.
          </p>
        </article>

        <article class="rounded-2xl border border-border-soft bg-bg-secondary p-5">
          <h3 class="font-title text-lg font-semibold text-text">
            Écris tes règles
          </h3>
          <p class="mt-2 leading-relaxed text-text-secondary">
            Programme les règles qui déterminent comment les cellules évoluent.
          </p>
        </article>

        <article class="rounded-2xl border border-border-soft bg-bg-secondary p-5">
          <h3 class="font-title text-lg font-semibold text-text">
            Observe le résultat
          </h3>
          <p class="mt-2 leading-relaxed text-text-secondary">
            Fais avancer la simulation et regarde quels motifs se forment au fil
            des étapes.
          </p>
        </article>
      </div>
    </div>
  </section>
  `,
})
export class HomePage {
  protected readonly darkMode = inject(ThemeService).darkMode;
}