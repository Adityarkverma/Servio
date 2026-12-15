import React from "react";
import { ArrowRight, Flame, Globe } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  getAreas,
  getCategories,
  getRecipeOfTheDay,
} from "@/lib/mealdb";
import Link from "next/link";
import Image from "next/image";
import { getCategoryEmoji, getCountryFlag ,hasCountryFlag} from "@/lib/data";

export default async function DashboardPage() {
  const [recipeData, categoriesData, areasData] = await Promise.all([
    getRecipeOfTheDay().catch((err) => {
      console.error("getRecipeOfTheDay failed:", err.message);
      return { recipe: null };
    }),
    getCategories().catch((err) => {
      console.error("getCategories failed:", err.message);
      return { categories: [] };
    }),
    getAreas().catch((err) => {
      console.error("getAreas failed:", err.message);
      return { areas: [] };
    }),
  ]);

  const recipeOfTheDay = recipeData?.recipe || null;
  const categories = categoriesData?.categories || [];
  const areas = areasData?.areas || [];

  const filteredAreas = [
  ...new Map(
    areas
      .filter((area) => hasCountryFlag(area.strArea))
      .map((area) => [area.strArea, area])
  ).values(),
];

  return (
    <div className="min-h-screen bg-stone-50 dark:bg-stone-950 py-16 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="mb-5">
          <h1 className="text-5xl md:text-7xl font-bold text-stone-900 dark:text-stone-100 mb-4 tracking-tight leading-tight">
            Fresh Recipes, Served Daily 🔥
          </h1>
          <p className="text-xl text-stone-600 dark:text-stone-400 font-light max-w-2xl">
            Discover thousands of recipes from around the world. Cook, create,
            and savor.
          </p>
        </div>

        {recipeOfTheDay && (
            <section  className="mb-24 relative">
               <div className="flex items-center gap-2 mb-6">
              <Flame className="w-6 h-6 text-orange-600" />
              <h2 className="text-3xl font-serif font-bold text-stone-900 dark:text-stone-100">
                Recipe of the Day
              </h2>
            </div> 
            <div className="absolute top-20 left-5 z-10 flex items-center gap-3 mb-6">
              <Badge
                variant="outline"
                className="border-2 border-orange-600 text-orange-700 dark:text-orange-300 bg-orange-50 dark:bg-orange-950/90 font-bold uppercase tracking-wide"
              >
                <Flame className="mr-1 w-4 h-4" />
                Today&apos;s Special
              </Badge>
            </div>

            <Link
              href={`/recipe?cook=${encodeURIComponent(
                recipeOfTheDay.strMeal
              )}`}
            >
                <div className="relative bg-white dark:bg-stone-900 border-2 border-stone-900 dark:border-stone-700 overflow-hidden hover:border-orange-600 dark:hover:border-orange-500 hover:shadow-lg transition-all duration-300 group cursor-pointer">
                    <div className="grid md:grid-cols-2 gap-0">
                        <div className="relative aspect-4/3 md:aspect-auto border-b-2 md:border-b-0 md:border-r-2 border-stone-900 dark:border-stone-700">
                            <Image
                            src={recipeOfTheDay.strMealThumb}
                            alt={recipeOfTheDay.strMeal}
                            fill
                            loading="eager"
                            className="object-cover"
                            sizes="(max-width: 768px) calc(100vw - 2rem), 576px"
                            />
                        </div>
                        <div className="p-8 md:p-12 flex flex-col justify-center">
                            <div className="flex flex-wrap gap-2 mb-6">
                                <Badge
                                    variant="outline"
                                    className="border-2 border-orange-600 text-orange-700 dark:text-orange-400 bg-orange-50 dark:bg-orange-950/50 font-bold"
                                >
                                    {recipeOfTheDay.strCategory}
                                </Badge>
                                <Badge
                                    variant="outline"
                                    className="border-2 border-stone-900 dark:border-stone-600 text-stone-700 dark:text-stone-300 bg-stone-50 dark:bg-stone-800 font-bold"
                                >
                                    <Globe className="w-3 h-3 mr-1" />
                                    {recipeOfTheDay.strArea}
                                </Badge>
                            </div>
                            <h3 className="text-4xl md:text-5xl font-bold text-stone-900 dark:text-stone-100 mb-4 group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors leading-tight">
                               {recipeOfTheDay.strMeal}
                            </h3>

                            <p className="text-stone-600 dark:text-stone-400 mb-6 line-clamp-3 font-light text-lg">
                                {recipeOfTheDay.strInstructions?.substring(0, 200)}...
                            </p>

                             <Button className="w-fit bg-orange-600 hover:bg-orange-700 text-white font-bold border-2 border-orange-700 px-6 py-5">
                                 Start Cooking <ArrowRight className="w-5 h-5 ml-2" />
                            </Button>
                        </div>
                    </div>
                </div>
            </Link>
            </section>
        )}
        <section className="mb-24">
            <div className="mb-8">
                <h2 className="text-4xl md:text-5xl font-bold text-stone-900 dark:text-stone-100 mb-2">
                   Browse by Category
                </h2>
                <p className="text-stone-600 dark:text-stone-400 text-lg font-light">
                   Find recipes that match your mood
                </p>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
            {categories.map((category) => (
              <Link
                key={category.strCategory}
                href={`/recipes/category/${category.strCategory.toLowerCase()}`}
              >
                <div className="bg-white dark:bg-stone-900 p-6 border-2 border-stone-200 dark:border-stone-800 hover:border-orange-600 dark:hover:border-orange-500 hover:shadow-lg transition-all text-center group cursor-pointer">
                  <div className="text-4xl mb-3">
                    {getCategoryEmoji(category.strCategory)}
                  </div>
                  <h3 className="font-bold text-stone-900 dark:text-stone-100 group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors text-sm">
                    {category.strCategory}
                  </h3>
                </div>
              </Link>
            ))}
          </div>
        </section>
        <section className="pb-12">
          <div className="mb-8">
            <h2 className="text-4xl md:text-5xl font-bold text-stone-900 dark:text-stone-100 mb-2">
              Explore World Cuisines
            </h2>
            <p className="text-stone-600 dark:text-stone-400 text-lg font-light">
              Travel the globe through food
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {filteredAreas.map((area) => (
              <Link
                key={area.strArea}
                href={`/recipes/cuisine/${area.strArea
                  .toLowerCase()
                  .replace(/\s+/g, "-")}`}
              >
                <div className="bg-stone-50 dark:bg-stone-900 p-5 border-2 border-stone-200 dark:border-stone-800 hover:border-orange-600 dark:hover:border-orange-500 hover:shadow-lg transition-all group cursor-pointer">
                  <div className="flex items-center ">
                    <span className="text-3xl">
                      {getCountryFlag(area.strArea)}
                    </span>
                    <span className="font-bold text-stone-900 dark:text-stone-100 group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors text-sm">
                      {area.strArea}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
