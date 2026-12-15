"use client"

import { getMealsByCategory } from "@/lib/mealdb";
import RecipeGrid from "@/components/RecipeGrid";
import { useParams } from "next/navigation"

export default function CategoryRecipesPage(){
    const params = useParams();
    const category = params.category;

    return(
        <RecipeGrid 
            type="category"
            value={category}
            fetchAction={getMealsByCategory}
            backLink="/dashboard"
        />
    ) 
}