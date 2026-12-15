import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowRight,Users, Clock, Flame, Star } from "lucide-react";
import {SITE_STATS,FEATURES,HOW_IT_WORKS_STEPS} from "@/lib/data"
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import Image from "next/image";

export default function Home() {
  return (
    <div className="min-h-screen bg-stone-50 dark:bg-stone-950 text-stone-900 dark:text-stone-100">
      <section className="pt-32 pb-20 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col md:flex-row items-center gap-12 md:gap-20">
            <div className="flex-1 text-center md:text-left">
              <Badge
                variant="outline"
                className="border-2 border-orange-600 text-orange-700 dark:text-orange-400 bg-orange-50 dark:bg-orange-950/50 text-sm font-bold mb-6 uppercase tracking-wide "
              >
                <Flame className="w-3.5 h-3.5" />
                #AI Cooking Assistant
              </Badge>

             <h1 className="text-6xl md:text-8xl font-bold mb-6 leading-[0.9] tracking-tight">
              Your ingredients.
              <br />
              <span className="font-serif italic text-orange-600 dark:text-orange-500">
                Endless possibilities.
              </span>
            </h1>
            <p className="text-xl md:text-2xl text-stone-600 dark:text-stone-400 mb-10 max-w-lg mx-auto md:mx-0 font-light">
              Just snap a picture of your ingredients and let <span className="italic underline decoration-2 decoration-orange-600">Servio</span> do the thinking. 
              Discover personalized recipes hiding in your kitchen.
            </p>
               <Link href="/dashboard">
                <Button
                  size="xl"
                  variant="primary"
                  className="px-8 py-6 text-lg"
                >
                  Start Cooking Free <ArrowRight className="ml-2 w-5 h-5" />
                </Button>
              </Link>
               <p className="mt-6 text-sm text-stone-500 dark:text-stone-400">
                <span className="font-bold text-stone-900 dark:text-stone-100">10k+ cooks</span>{" "}
                joined last month
              </p>
            </div>
            <Card className="relative aspect-square md:aspect-4/5 border-4 border-stone-900 dark:border-stone-700 bg-stone-200 dark:bg-stone-800 overflow-hidden py-0">
              <Image
                src="/pasta-dish.png"
                alt="Delicious pasta dish"
                width={500}
                height={500}
                loading="eager"
                className="w-full h-full object-cover"
              />
              <Card className="absolute bottom-8 left-8 right-8 bg-white/95 dark:bg-stone-900/95 backdrop-blur-sm border-2 border-stone-900 dark:border-stone-700 py-0">
                <CardContent className="p-4">
                  <div className="mb-2">
                    <div className="flex items-center flex-wrap gap-2">
                      <h3 className="font-bold text-lg leading-snug text-stone-900 dark:text-stone-100">
                        Rustic Tomato Basil Pasta
                      </h3>
                      <Badge
                        variant="outline"
                        className="border-2 border-green-700 dark:border-green-500 bg-green-50 dark:bg-green-950/60 text-green-700 dark:text-green-400 font-bold"
                      >
                        98% MATCH
                      </Badge>
                    </div>
                    <div className="flex gap-0.5 mt-1">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          className="w-3 h-3 fill-orange-500 text-orange-500"
                        />
                      ))}
                    </div>
                  </div>
                  <div className="flex gap-4 text-xs text-stone-500 dark:text-stone-400 font-medium">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" /> 25 mins
                    </span>
                    <span className="flex items-center gap-1">
                      <Users className="w-3 h-3" /> 2 servings
                    </span>
                  </div>
                </CardContent>
              </Card>
            </Card>
          </div>
        </div>
      </section>
      

      {/* Stats section */}
      <section className="py-12 border-y-2 border-stone-900 bg-stone-900">
        <div className="max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8 text-center px-4">
          {SITE_STATS.map((stat, i) => (
            <div key={i}>
              <div className="text-4xl font-bold mb-1 text-stone-50">
                {stat.val}
              </div>
              <Badge
                variant="secondary"
                className="bg-transparent text-orange-500 text-sm uppercase tracking-wider font-medium border-none"
              >
                {stat.label}
              </Badge>
            </div>
          ))}
        </div>
      </section>

      <section className="py-24 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="mb-16">
            <h2 className="text-5xl md:text-6xl font-bold mb-4">
              Your Smart Kitchen
            </h2>
            <p className="text-stone-600 dark:text-stone-400 text-xl font-light">
              Everything you need to master your meal prep.
            </p>
          </div>
          <div className="grid md:grid-cols-2 gap-6">
            {FEATURES.map((feature, index) => {
              const IconComponent = feature.icon;
              return (
                <Card
                  key={index}
                  className="border-2 border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 hover:border-orange-600 dark:hover:border-orange-500 hover:shadow-lg transition-all group py-0"
                >
                  <CardContent className="p-8">
                    <div className="flex justify-between items-start mb-6">
                      <div className="border-2 border-stone-200 dark:border-stone-700 bg-orange-50 dark:bg-orange-950/50 text-stone-900 dark:text-orange-400 p-3 group-hover:border-orange-600 group-hover:bg-orange-100 dark:group-hover:bg-orange-950 transition-colors">
                        <IconComponent className="w-6 h-6" />
                      </div>
                      <Badge
                        variant="secondary"
                        className="text-xs font-mono bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300 uppercase tracking-wide border border-stone-200 dark:border-stone-700"
                      >
                        {feature.limit}
                      </Badge>
                    </div>
                    <h3 className="text-2xl font-bold mb-3">{feature.title}</h3>
                    <p className="text-stone-600 dark:text-stone-400 text-lg font-light">
                      {feature.description}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>
      <section className="py-24 px-4 border-y-2 border-stone-200 dark:border-stone-800 bg-stone-900 text-stone-50">
          <div className="max-w-5xl mx-auto">
            <h2 className="text-5xl md:text-6xl font-bold mb-16">
            Cook in 3 Steps
            </h2>
            <div className="space-y-12">
            {HOW_IT_WORKS_STEPS.map((item, i) => (
              <div key={i}>
                <div className="flex gap-6 items-start">
                  <Badge
                    variant="outline"
                    className="text-6xl font-bold text-orange-500 border-none bg-transparent p-0 h-auto"
                  >
                    {item.step}
                  </Badge>
                  <div>
                    <h3 className="text-2xl font-bold mb-3">{item.title}</h3>
                    <p className="text-lg text-stone-400 font-light">
                      {item.desc}
                    </p>
                  </div>
                </div>
                {i < HOW_IT_WORKS_STEPS.length - 1 && (
                  <hr className="my-8 bg-stone-700" />
                )}
              </div>
            ))}
          </div>
          </div>
      </section>
    </div>
  );
}
