"use client"

import { getMealsByArea } from "@/lib/mealdb";
import RecipeGrid from "@/components/RecipeGrid";
import { useParams } from "next/navigation"

export default function CuisineRecipesPage(){
    const params = useParams();
    const cuisine = params.cuisine;

    return(
        <RecipeGrid 
            type="cuisine"
            value={cuisine}
            fetchAction={getMealsByArea}
            backLink="/dashboard"
        />
    ) 
}