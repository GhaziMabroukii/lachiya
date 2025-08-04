import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useRoute, useLocation } from "wouter";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertOfferSchema } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { z } from "zod";
import { MapPin, Home, Bed, Bath, Phone, MessageCircle, Banknote } from "lucide-react";

type OfferFormData = z.infer<typeof insertOfferSchema>;

export default function PropertyDetails() {
  const [, params] = useRoute("/property/:id");
  const [, navigate] = useLocation();
  const [isOfferDialogOpen, setIsOfferDialogOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const propertyId = params?.id ? parseInt(params.id) : 0;

  // Get current user from localStorage
  const currentUser = JSON.parse(localStorage.getItem("user") || "{}");

  const { data: property, isLoading } = useQuery({
    queryKey: ["/api/properties", propertyId],
    enabled: propertyId > 0,
  });

  const form = useForm<OfferFormData>({
    resolver: zodResolver(insertOfferSchema.extend({
      message: z.string().min(10, "Le message doit contenir au moins 10 caractères"),
      amount: z.number().min(1, "Le montant doit être supérieur à 0"),
    })),
    defaultValues: {
      propertyId: propertyId,
      tenantId: currentUser.id,
      ownerId: property?.ownerId || 0,
      amount: 0,
      message: "",
      status: "pending",
    },
  });

  const createOfferMutation = useMutation({
    mutationFn: (data: OfferFormData) => apiRequest("/api/offers", {
      method: "POST",
      body: JSON.stringify(data),
    }),
    onSuccess: () => {
      toast({
        title: "Offre envoyée",
        description: "Votre offre a été envoyée au propriétaire avec succès!",
      });
      setIsOfferDialogOpen(false);
      form.reset();
      queryClient.invalidateQueries({ queryKey: ["/api/offers"] });
    },
    onError: () => {
      toast({
        title: "Erreur",
        description: "Impossible d'envoyer l'offre. Veuillez réessayer.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: OfferFormData) => {
    const offerData = {
      ...data,
      propertyId: propertyId,
      tenantId: currentUser.id,
      ownerId: property?.ownerId || 0,
    };
    createOfferMutation.mutate(offerData);
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="animate-pulse space-y-4">
          <div className="h-64 bg-gray-200 rounded-lg"></div>
          <div className="h-8 bg-gray-200 rounded w-3/4"></div>
          <div className="h-4 bg-gray-200 rounded w-1/2"></div>
        </div>
      </div>
    );
  }

  if (!property) {
    return (
      <div className="container mx-auto px-4 py-8 text-center">
        <h1 className="text-2xl font-bold mb-4">Propriété non trouvée</h1>
        <Button onClick={() => navigate("/")}>Retour à l'accueil</Button>
      </div>
    );
  }

  const canMakeOffer = currentUser.id && currentUser.id !== property.ownerId && property.status === "Disponible";

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Property Info */}
        <div className="lg:col-span-2 space-y-6">
          {/* Property Images */}
          {property.images && property.images.length > 0 && (
            <div className="aspect-video bg-gray-100 rounded-lg overflow-hidden">
              <img
                src={property.images[0]}
                alt={property.title}
                className="w-full h-full object-cover"
              />
            </div>
          )}

          {/* Property Details */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Home className="h-6 w-6" />
                {property.title}
              </CardTitle>
              <div className="flex items-center gap-2 text-muted-foreground">
                <MapPin className="h-4 w-4" />
                {property.location}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-4 text-sm">
                <Badge variant="secondary" className="flex items-center gap-1">
                  <Bed className="h-3 w-3" />
                  {property.bedrooms} chambre(s)
                </Badge>
                <Badge variant="secondary" className="flex items-center gap-1">
                  <Bath className="h-3 w-3" />
                  {property.bathrooms} salle(s) de bain
                </Badge>
                <Badge variant="outline">{property.category}</Badge>
                <Badge variant={property.status === "Disponible" ? "default" : "destructive"}>
                  {property.status}
                </Badge>
              </div>

              <div className="text-2xl font-bold text-primary">
                {property.price} TND / mois
              </div>

              {property.description && (
                <div>
                  <h3 className="font-semibold mb-2">Description</h3>
                  <p className="text-muted-foreground">{property.description}</p>
                </div>
              )}

              {property.amenities && property.amenities.length > 0 && (
                <div>
                  <h3 className="font-semibold mb-2">Équipements</h3>
                  <div className="flex flex-wrap gap-2">
                    {property.amenities.map((amenity, index) => (
                      <Badge key={index} variant="outline">
                        {amenity}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Contact Sidebar */}
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Contactez le propriétaire</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Make Offer Button */}
              {canMakeOffer && (
                <Dialog open={isOfferDialogOpen} onOpenChange={setIsOfferDialogOpen}>
                  <DialogTrigger asChild>
                    <Button className="w-full" size="lg">
                      <Banknote className="mr-2 h-4 w-4" />
                      Faire une offre
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-md">
                    <DialogHeader>
                      <DialogTitle>Faire une offre</DialogTitle>
                    </DialogHeader>
                    <Form {...form}>
                      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <FormField
                          control={form.control}
                          name="amount"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Montant proposé (TND/mois)</FormLabel>
                              <FormControl>
                                <Input
                                  type="number"
                                  placeholder={`Prix affiché: ${property.price} TND`}
                                  {...field}
                                  onChange={(e) => field.onChange(Number(e.target.value))}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="message"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Message au propriétaire</FormLabel>
                              <FormControl>
                                <Textarea
                                  placeholder="Expliquez pourquoi vous êtes intéressé par cette propriété..."
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <Button 
                          type="submit" 
                          className="w-full"
                          disabled={createOfferMutation.isPending}
                        >
                          {createOfferMutation.isPending ? "Envoi en cours..." : "Envoyer l'offre"}
                        </Button>
                      </form>
                    </Form>
                  </DialogContent>
                </Dialog>
              )}

              {/* Contact Button */}
              <Button 
                variant="outline" 
                className="w-full" 
                size="lg"
                onClick={() => navigate("/messages")}
              >
                <MessageCircle className="mr-2 h-4 w-4" />
                Contacter le propriétaire
              </Button>

              {/* Show login message if not logged in */}
              {!currentUser.id && (
                <p className="text-sm text-muted-foreground text-center">
                  <Button 
                    variant="link" 
                    className="p-0 h-auto"
                    onClick={() => navigate("/login")}
                  >
                    Connectez-vous
                  </Button>
                  {" "}pour faire une offre ou contacter le propriétaire
                </p>
              )}

              {/* Show owner message if viewing own property */}
              {currentUser.id === property.ownerId && (
                <p className="text-sm text-muted-foreground text-center">
                  C'est votre propriété
                </p>
              )}

              {/* Show unavailable message if property is not available */}
              {property.status !== "Disponible" && canMakeOffer && (
                <p className="text-sm text-muted-foreground text-center">
                  Cette propriété n'est plus disponible
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}